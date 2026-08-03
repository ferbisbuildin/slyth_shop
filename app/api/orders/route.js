import { NextResponse } from 'next/server';

import { priceCart, createOrder } from '@/lib/orders';
import { rateLimit } from '@/lib/rate-limit';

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
  const limited = rateLimit(request, { name: 'orders', limit: 5, windowMs: 60_000 });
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

  let created;
  try {
    created = await createOrder({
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
    console.error('[api/orders] createOrder failed:', err?.message ?? err);
    // A stock error can surface here too if two orders raced for the last unit.
    if (/insufficient stock/i.test(err?.message ?? '')) {
      return bad('An item just went out of stock. Please review your cart.', 409);
    }
    return bad('Could not place your order. Please try again.', 500);
  }

  // For COD, confirm now — no gateway. PhonePe orders stay CREATED until the
  // payment-create route runs, so the client branches on paymentMethod.
  if (paymentMethod === 'COD') {
    const { transitionOrderStatus } = await import('@/lib/orders');
    await transitionOrderStatus(created.merchantOrderId, 'CREATED', 'COD_CONFIRMED');
  }

  return NextResponse.json({
    merchantOrderId: created.merchantOrderId,
    totalPaise: created.totalPaise,
    paymentMethod,
  });
}
