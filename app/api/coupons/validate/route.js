import { NextResponse } from 'next/server';

import { createServiceClient } from '@/lib/supabase/server';
import { rateLimit } from '@/lib/rate-limit';
import { formatPaise } from '@/lib/money';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/coupons/validate  { code, subtotalPaise }
 *
 * The single source of coupon truth for the storefront. The checkout UI used to
 * hardcode SLYTH20 / FREE500 -- codes that do not exist in the database -- so a
 * customer saw a discount applied and was then charged full price, because
 * priceCart silently ignores an unknown code server-side.
 *
 * This validates against the real coupons table with the same rules priceCart
 * uses, so what the UI shows and what the order is charged always agree. It
 * returns only the fields the UI needs to display a discount; it never trusts a
 * client-supplied amount.
 */
export async function POST(request) {
  // Each call is a DB lookup; a coupon field firing per keystroke, or an
  // attacker guessing codes, should not become unbounded queries.
  const limited = await rateLimit(request, { name: 'coupon', limit: 20, windowMs: 60_000 });
  if (limited) return limited;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ valid: false, error: 'Invalid request.' }, { status: 400 });
  }

  const code = String(body?.code ?? '').trim().toUpperCase();
  const subtotalPaise = Number(body?.subtotalPaise);

  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
    return NextResponse.json({ valid: false, error: 'Enter a valid coupon code.' });
  }
  if (!Number.isInteger(subtotalPaise) || subtotalPaise < 0) {
    return NextResponse.json({ valid: false, error: 'Invalid cart total.' }, { status: 400 });
  }

  const supabase = createServiceClient();
  const { data: coupon, error } = await supabase
    .from('coupons')
    .select('code, type, value, min_order_paise, active, expires_at, max_uses')
    .eq('code', code)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ valid: false, error: 'Could not check that code.' }, { status: 503 });
  }

  if (!coupon || !coupon.active) {
    return NextResponse.json({ valid: false, error: 'That coupon is not valid.' });
  }
  if (coupon.expires_at && new Date(coupon.expires_at) <= new Date()) {
    return NextResponse.json({ valid: false, error: 'That coupon has expired.' });
  }
  // Total-use cap (per-email caps are enforced when the order is placed).
  if (coupon.max_uses != null) {
    const { count } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('coupon_code', coupon.code)
      .not('status', 'in', '(FAILED,EXPIRED,CANCELLED)');
    if ((count ?? 0) >= coupon.max_uses) {
      return NextResponse.json({ valid: false, error: 'This coupon has been fully redeemed.' });
    }
  }
  if (subtotalPaise < Number(coupon.min_order_paise)) {
    const min = formatPaise(Number(coupon.min_order_paise));
    return NextResponse.json({ valid: false, error: `Spend ${min} to use this code.` });
  }

  // Return the coupon as the UI's discount shape. type is normalised to the
  // lowercase the cart's discount reducer expects.
  return NextResponse.json({
    valid: true,
    code: coupon.code,
    type: coupon.type === 'PERCENT' ? 'percent' : 'flat',
    value: coupon.type === 'PERCENT' ? Number(coupon.value) : Number(coupon.value),
  });
}
