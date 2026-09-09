'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit, AdminAuthError } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { parseCouponFields, CouponError } from '@/lib/coupon-input';
import { rateLimitAction } from '@/lib/rate-limit';

/**
 * Coupon actions.
 *
 * A PERCENT coupon's `value` is a whole percent (1..100). A FIXED coupon's
 * `value` is paise. Two different units in one column is a trap, so the DB
 * enforces the percent range with a CHECK and lib/coupon-input.js does the
 * rupee-to-paise conversion exactly once.
 *
 * The code is the primary key and orders reference it, so it is immutable after
 * creation: renaming a coupon would orphan the order history that points at it.
 */

function toResult(err, tag) {
  if (err instanceof CouponError) return { error: err.message };
  if (err instanceof AdminAuthError) return { error: err.message };
  console.error(`[${tag}]`, err?.message ?? err);
  return { error: 'Something went wrong. Please try again.' };
}

export async function createCoupon(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'createCoupon.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'coupon.create', limit: 30, windowMs: 60_000 });
  if (limited) return limited;

  let parsed;
  try {
    parsed = parseCouponFields(formData, { mode: 'create' });
  } catch (err) {
    return toResult(err, 'createCoupon.validate');
  }

  const supabase = createServiceClient();
  const { error } = await supabase.from('coupons').insert(parsed.fields);

  if (error) {
    if (error.code === '23505') return { error: `Coupon ${parsed.code} already exists.` };
    return toResult(new Error(error.message), 'createCoupon');
  }

  await audit(admin, 'coupon.create', {
    targetType: 'coupon',
    targetId: parsed.code,
    detail: parsed.fields,
  });

  revalidatePath('/admin/coupons');
  return { ok: true };
}

export async function updateCoupon(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'updateCoupon.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'coupon.update', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  let parsed;
  try {
    parsed = parseCouponFields(formData, { mode: 'update' });
  } catch (err) {
    return toResult(err, 'updateCoupon.validate');
  }

  const supabase = createServiceClient();

  const { data: before, error: readError } = await supabase
    .from('coupons')
    .select('code, type, value, min_order_paise, active, expires_at, max_redemptions, times_redeemed')
    .eq('code', parsed.code)
    .maybeSingle();

  if (readError) return toResult(new Error(readError.message), 'updateCoupon.read');
  if (!before) return { error: 'That coupon no longer exists.' };

  // Lowering the limit below what has already been redeemed would leave the
  // counter above the cap: the coupon reads "60 of 50 used", and every future
  // redemption is refused anyway. Refuse the edit and say so plainly rather
  // than accepting a number that means nothing.
  if (
    parsed.fields.max_redemptions != null &&
    parsed.fields.max_redemptions < Number(before.times_redeemed ?? 0)
  ) {
    return {
      error:
        `This coupon has already been used ${before.times_redeemed} times, ` +
        'so the limit cannot be set below that. Disable it instead to stop further use.',
    };
  }

  // `code` is not in the patch: it is the primary key and orders reference it.
  const { error } = await supabase.from('coupons').update(parsed.fields).eq('code', parsed.code);
  if (error) return toResult(new Error(error.message), 'updateCoupon');

  await audit(admin, 'coupon.update', {
    targetType: 'coupon',
    targetId: parsed.code,
    detail: { before, after: parsed.fields },
  });

  revalidatePath('/admin/coupons');
  return { ok: true };
}

export async function toggleCoupon(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'toggleCoupon.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'coupon.toggle', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  const code = String(formData.get('code') ?? '').trim().toUpperCase();
  if (!code) return { error: 'Missing coupon code.' };
  const active = formData.get('active') === 'true';

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('coupons')
    .update({ active })
    .eq('code', code)
    .select('code')
    .maybeSingle();

  if (error) return toResult(new Error(error.message), 'toggleCoupon');
  if (!data) return { error: 'That coupon no longer exists.' };

  await audit(admin, active ? 'coupon.enable' : 'coupon.disable', {
    targetType: 'coupon',
    targetId: code,
  });

  revalidatePath('/admin/coupons');
  return { ok: true };
}

/**
 * Delete a coupon, but only one no order has used.
 *
 * orders.coupon_code is ON DELETE SET NULL, so deleting a used coupon would
 * succeed and quietly erase which discount an order was given -- the order's
 * `discount_paise` would remain with nothing to explain it. Disabling is the
 * right move for a coupon with history, and it is what the message points at.
 */
export async function deleteCoupon(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'deleteCoupon.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'coupon.delete', limit: 20, windowMs: 60_000 });
  if (limited) return limited;

  const code = String(formData.get('code') ?? '').trim().toUpperCase();
  if (!code) return { error: 'Missing coupon code.' };

  const supabase = createServiceClient();

  const { count, error: countError } = await supabase
    .from('orders')
    .select('id', { count: 'exact', head: true })
    .eq('coupon_code', code);

  if (countError) return toResult(new Error(countError.message), 'deleteCoupon.count');

  if ((count ?? 0) > 0) {
    return {
      error:
        `${code} has been used on ${count} order${count === 1 ? '' : 's'}, so deleting it would ` +
        'erase which discount those orders were given. Disable it instead.',
      suggestDisable: true,
    };
  }

  const { error } = await supabase.from('coupons').delete().eq('code', code);
  if (error) return toResult(new Error(error.message), 'deleteCoupon');

  await audit(admin, 'coupon.delete', { targetType: 'coupon', targetId: code });

  revalidatePath('/admin/coupons');
  return { ok: true, deleted: true };
}
