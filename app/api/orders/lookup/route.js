import { NextResponse } from 'next/server';

import { getOrderByMerchantId } from '@/lib/orders';
import { rateLimit } from '@/lib/rate-limit';
import { getCurrentUser } from '@/lib/supabase/ssr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/orders/lookup  { merchantOrderId, email? }
 *
 * Guest order tracking. Migration 0002 describes this route as the guest path
 * and deliberately gives `orders` no email-scoped RLS policy, because a policy
 * matching on email would let anyone enumerate orders by guessing addresses.
 * The route never existed, so /track ran on hardcoded mock data.
 *
 * Access rule, in order:
 *   - The signed-in owner of the order may read it.
 *   - Anyone else must present BOTH the merchantOrderId and the email on the
 *     order. The id is ~80 bits of randomUUID, so it is not guessable; the
 *     email second factor means a leaked id alone (in a screenshot, a shared
 *     link, a support ticket) does not expose the shipping address.
 *
 * What comes back is deliberately narrow: status, totals, item names and the
 * city. Never the full address, phone, or payment payload -- the response is
 * the *tracking* view, not the order record.
 */
export async function POST(request) {
  // An id is unguessable, but an email is not. Throttle so this cannot be used
  // to test addresses against a known order id.
  const limited = await rateLimit(request, { name: 'order-lookup', limit: 10, windowMs: 60_000 });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const merchantOrderId = String(body?.merchantOrderId ?? '').trim();
  const email = String(body?.email ?? '').trim().toLowerCase();

  // Same charset the orders table enforces. Rejecting here keeps malformed
  // input away from the database entirely.
  if (!/^[A-Za-z0-9_-]{1,63}$/.test(merchantOrderId)) {
    return NextResponse.json({ error: 'Enter a valid order reference.' }, { status: 400 });
  }

  // Both lookups always run, and always before any branch.
  //
  // Resolving the session lazily -- only after finding an order -- made the
  // 404 for a non-existent reference measurably faster than the 404 for a real
  // reference with the wrong email, because the latter additionally paid for an
  // auth.getUser() round-trip. That latency difference is an existence oracle,
  // which defeats the point of returning one indistinguishable message.
  let order;
  let user = null;
  try {
    [order, user] = await Promise.all([
      getOrderByMerchantId(merchantOrderId),
      getCurrentUser().catch(() => null),
    ]);
  } catch (err) {
    console.error('[api/orders/lookup]', err?.message ?? err);
    return NextResponse.json({ error: 'Could not look up that order.' }, { status: 503 });
  }

  // One message for "no such order" and for "wrong email". Distinguishing them
  // would confirm that a given reference exists.
  const notFound = NextResponse.json(
    { error: 'No order matches that reference and email.' },
    { status: 404 },
  );

  if (!order) return notFound;

  const isOwner = Boolean(user?.id) && order.user_id === user.id;
  const emailMatches = email.length > 0 && String(order.email ?? '').toLowerCase() === email;

  if (!isOwner && !emailMatches) return notFound;

  return NextResponse.json({ order: toTrackingView(order) });
}

/**
 * The customer-safe projection of an order.
 *
 * Built as an explicit allowlist rather than by deleting fields: a future
 * column added to `orders` must not appear here by default.
 */
function toTrackingView(order) {
  const address = order.shipping_address ?? {};

  return {
    merchantOrderId: order.merchant_order_id,
    status: order.status,
    placedAt: order.created_at,
    totalPaise: Number(order.total_paise),
    paymentMethod: order.payment_method,
    // City and state only. The full address is not needed to track a parcel and
    // would turn a leaked reference into a doxxing vector.
    shippingCity: address.city ?? null,
    shippingState: address.state ?? null,
    recipientName: address.name ?? null,
    courier: order.courier_name ?? null,
    trackingNumber: order.tracking_number ?? null,
    trackingUrl: order.tracking_url ?? null,
    items: (order.order_items ?? []).map((i) => ({
      name: i.name_snapshot,
      size: i.size_snapshot,
      color: i.color_snapshot,
      imageUrl: i.image_url_snapshot,
      qty: i.qty,
      pricePaise: Number(i.price_paise_snapshot),
    })),
  };
}
