import { NextResponse } from 'next/server';

import { priceCart, createOrder, transitionOrderStatus } from '@/lib/orders';
import { rateLimit } from '@/lib/rate-limit';
import { getCurrentUser } from '@/lib/supabase/ssr';
// Static, not a dynamic import on the error path: a module-resolution failure
// would otherwise surface only mid-incident, when the restock matters most.
import { createServiceClient } from '@/lib/supabase/server';
import { createPayment } from '@/lib/phonepe/client';
import { absoluteUrl } from '@/lib/site-url';
import { isChargeable } from '@/lib/money';
import { sendOrderPlacedEmails } from '@/lib/order-emails';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/orders
 *
 * Body: {
 *   items: [{ variantId, qty }],          // WHAT to buy. Never how much.
 *   contact: { email, phone },
 *   shippingAddress: { ... },
 *   paymentMethod: 'COD' | 'PHONEPE',
 *   couponCode?, giftWrap?, orderNote?
 * }
 *
 * The server re-reads every price and stock level from the database and
 * computes the total. Any amount in the request body is ignored. For COD the
 * order is confirmed immediately; for PhonePe it is left CREATED and the client
 * then calls the payment-create route.
 */
function bad(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,15}$/;

// Only these fields, each capped. Returns a clean object, or null if the
// address is unusable (missing a deliverable location).
const ADDRESS_FIELDS = {
  name: 80,
  line1: 200,
  line2: 200,
  city: 80,
  state: 80,
  pincode: 12,
};

function validateAddress(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const out = {};
  for (const [field, max] of Object.entries(ADDRESS_FIELDS)) {
    const v = input[field];
    if (v == null) continue;
    if (typeof v !== 'string') return null;
    const trimmed = v.trim();
    if (trimmed.length > max) return null;
    if (trimmed) out[field] = trimmed;
  }
  // Must have somewhere to ship to.
  if (!out.line1 || !out.city || !out.pincode) return null;
  return out;
}

export async function POST(request) {
  // Order creation decrements real stock and (for COD) auto-confirms, so an
  // unthrottled loop could zero out the catalog for free. Cap it hard.
  const limited = await rateLimit(request, { name: 'orders', limit: 5, windowMs: 60_000 });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return bad('Invalid JSON.');
  }

  const { items, contact, shippingAddress, paymentMethod, couponCode, giftWrap, orderNote } = body ?? {};

  // --- validate shape, before touching the database ---
  if (!Array.isArray(items) || items.length === 0) return bad('Your cart is empty.');
  if (items.length > 50) return bad('Too many items.');
  for (const it of items) {
    if (typeof it?.variantId !== 'string' || !Number.isInteger(it?.qty) || it.qty < 1 || it.qty > 20) {
      return bad('Invalid cart item.');
    }
  }
  if (!contact || !EMAIL_RE.test(contact.email ?? '')) return bad('A valid email is required.');
  if (!PHONE_RE.test(contact.phone ?? '')) return bad('A valid phone number is required.');
  if (paymentMethod !== 'COD' && paymentMethod !== 'PHONEPE') return bad('Unsupported payment method.');
  if (orderNote && String(orderNote).length > 500) return bad('Order note is too long.');

  // Coupon code: same charset the admin uses to create one. Cheap to reject a
  // malformed value here rather than send an unbounded string to the database.
  if (couponCode != null && !/^[A-Za-z0-9_-]{3,20}$/.test(String(couponCode))) {
    return bad('Invalid coupon code.');
  }

  // Shipping address: an explicit field whitelist with per-field length caps.
  // Without this the field is an unbounded jsonb blob -- an attacker could store
  // megabytes per order. Only these fields are kept; anything else is dropped.
  const cleanAddress = validateAddress(shippingAddress);
  if (!cleanAddress) return bad('A valid shipping address is required.');

  // --- price server-side; the client's numbers never enter this ---
  let priced;
  try {
    priced = await priceCart(items, {
      couponCode: couponCode ?? null,
      giftWrap: Boolean(giftWrap),
    });
  } catch (err) {
    // priceCart throws customer-safe messages (empty cart, out of stock, …).
    return bad(err.message ?? 'Could not price your cart.', 409);
  }

  // Who is buying. Guests are allowed (user is null); a signed-in buyer gets
  // the order linked to their account so it appears in their order history.
  // This is read from the session cookie, never from the request body.
  let userId = null;
  try {
    const user = await getCurrentUser();
    userId = user?.id ?? null;
  } catch {
    // A broken session must not block a guest checkout.
  }

  let created;
  try {
    created = await createOrder({
      userId,
      contact: { email: contact.email, phone: contact.phone },
      // The validated, whitelisted address -- not the raw body. Validating the
      // request but then storing the original object would defeat the point:
      // the unbounded blob is what would reach the database.
      shippingAddress: cleanAddress,
      paymentMethod,
      priced,
      giftWrap: Boolean(giftWrap),
      orderNote: orderNote ? String(orderNote) : '',
    });
  } catch (err) {
    const detail = err?.message ?? String(err);
    console.error('[api/orders] createOrder failed:', detail);

    // A stock error can surface here too if two orders raced for the last unit.
    if (/insufficient stock/i.test(detail)) {
      return bad('An item just went out of stock. Please review your cart.', 409);
    }

    if (/coupon limit reached/i.test(detail)) {
      return bad('This coupon has reached its usage limit. Remove it and try again.', 409);
    }

    // The signature mismatch you get by deploying this code without running
    // migration 0008. It fails every checkout, and the generic message below
    // gives whoever is on call nothing to go on -- so name it explicitly.
    if (/Could not find the function public\.create_order/i.test(detail)) {
      console.error(
        '[api/orders] create_order signature mismatch: supabase/migrations/' +
          '0008_restock_and_user_link.sql has not been applied to this database. ' +
          'Run the pending migrations; every checkout fails until you do.',
      );
    }

    return bad('Could not place your order. Please try again.', 500);
  }

  // COD confirms immediately -- no gateway involved.
  if (paymentMethod === 'COD') {
    if (await transitionOrderStatus(created.merchantOrderId, 'CREATED', 'COD_CONFIRMED')) {
      await sendOrderPlacedEmails(created.merchantOrderId);
    }

    return NextResponse.json({
      merchantOrderId: created.merchantOrderId,
      totalPaise: created.totalPaise,
      paymentMethod,
    });
  }

  // --- PhonePe: create the payment and hand back the hosted-checkout URL ---
  //
  // The order row already exists and its stock is reserved, so a failure here
  // must not leave the customer with a silent orphan. On any error the order is
  // marked FAILED and its stock returned, and the customer is told to use COD
  // rather than shown a success screen for an order that cannot be paid.
  if (!isChargeable(created.totalPaise)) {
    await failAndRestock(created.merchantOrderId);
    return bad('Order total is below the ₹1 minimum for online payment.', 409);
  }

  try {
    const payment = await createPayment({
      merchantOrderId: created.merchantOrderId,
      amountPaise: created.totalPaise,
      // Where PhonePe sends the browser afterwards. It carries no outcome we
      // trust: the return route re-asks PhonePe what actually happened.
      redirectUrl: absoluteUrl(`/checkout/return?order=${encodeURIComponent(created.merchantOrderId)}`),
      expireAfterSeconds: 900,
    });

    // Reserve the order against the gateway session before redirecting, so a
    // webhook that arrives while the customer is still on PhonePe's page finds
    // the order in the state it expects.
    await transitionOrderStatus(created.merchantOrderId, 'CREATED', 'PENDING_PAYMENT', {
      phonepe_order_id: payment.phonepeOrderId ?? null,
    });

    return NextResponse.json({
      merchantOrderId: created.merchantOrderId,
      totalPaise: created.totalPaise,
      paymentMethod,
      redirectUrl: payment.redirectUrl,
    });
  } catch (err) {
    // Never echo the gateway error to the browser: it can carry credentials and
    // internal codes. Log it, return something a customer can act on.
    console.error('[api/orders] PhonePe createPayment failed:', err?.message ?? err);

    await failAndRestock(created.merchantOrderId);

    return NextResponse.json(
      {
        error:
          'Online payment is unavailable right now. Please try again or choose Cash on Delivery.',
        paymentMethod,
      },
      { status: 502 },
    );
  }
}

/**
 * Mark an unpayable order FAILED and give back the stock it reserved.
 *
 * The restock is gated on the transition actually winning. Firing it
 * unconditionally would restock an order that something else had already moved
 * on -- in the window between createPayment returning and the CREATED ->
 * PENDING_PAYMENT transition below, a fast webhook can settle the order to
 * PAID, and restocking a paid order hands its inventory to someone else.
 * `restocked_at` inside the RPC is the second line of defence, not the first.
 *
 * Best-effort otherwise: a failure here is logged, not surfaced. The customer
 * already has an accurate error, and a stuck reservation is a smaller problem
 * than a 500 on a request that otherwise behaved correctly.
 */
async function failAndRestock(merchantOrderId) {
  try {
    const moved = await transitionOrderStatus(merchantOrderId, 'CREATED', 'FAILED');
    if (!moved) {
      console.warn(
        `[api/orders] ${merchantOrderId} was no longer CREATED; not restocking.`,
      );
      return;
    }

    const supabase = createServiceClient();
    const { data } = await supabase
      .from('orders')
      .select('id')
      .eq('merchant_order_id', merchantOrderId)
      .maybeSingle();

    if (data?.id) await supabase.rpc('restock_order', { p_order_id: data.id });
  } catch (err) {
    console.error('[api/orders] restock after failure:', err?.message ?? err);
  }
}
