import { NextResponse } from 'next/server';

import { priceCart, createOrder } from '@/lib/orders';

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

export async function POST(request) {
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
  if (!shippingAddress || typeof shippingAddress !== 'object') return bad('A shipping address is required.');
  if (paymentMethod !== 'COD' && paymentMethod !== 'PHONEPE') return bad('Unsupported payment method.');
  if (orderNote && String(orderNote).length > 500) return bad('Order note is too long.');

  // --- price server-side; the client's numbers never enter this ---
  let priced;
  try {
    priced = await priceCart(items, { couponCode: couponCode ?? null });
  } catch (err) {
    // priceCart throws customer-safe messages (empty cart, out of stock, …).
    return bad(err.message ?? 'Could not price your cart.', 409);
  }

  let created;
  try {
    created = await createOrder({
      contact: { email: contact.email, phone: contact.phone },
      shippingAddress,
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
