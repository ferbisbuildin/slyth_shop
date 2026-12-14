'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { rupeesToPaise } from '@/lib/money';

/**
 * Coupon actions.
 *
 * A PERCENT coupon's `value` is a whole percent (1..100). A FIXED coupon's
 * `value` is paise. Two different units in one column is a trap, so the DB
 * enforces the percent range with a CHECK and the admin form converts rupees to
 * paise only for FIXED.
 */
export async function createCoupon(_prev, formData) {
  const admin = await requireAdmin();

  const code = String(formData.get('code') ?? '').trim().toUpperCase();
  const type = String(formData.get('type') ?? '');
  const rawValue = String(formData.get('value') ?? '').trim();
  const minOrder = String(formData.get('minOrder') ?? '').trim();

  if (!/^[A-Z0-9_-]{3,20}$/.test(code)) {
    return { error: 'Code must be 3–20 characters: letters, numbers, _ or -.' };
  }
  if (type !== 'PERCENT' && type !== 'FIXED') {
    return { error: 'Choose a discount type.' };
  }

  const n = Number(rawValue);
  if (!Number.isFinite(n) || n <= 0) return { error: 'Enter a positive discount value.' };

  let value;
  if (type === 'PERCENT') {
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      return { error: 'A percentage must be a whole number between 1 and 100.' };
    }
    value = n;
  } else {
    value = rupeesToPaise(n); // FIXED is stored in paise
  }

  const minOrderPaise = minOrder ? rupeesToPaise(Number(minOrder)) : 0;

  // Optional limits: blank = unlimited.
  const optInt = (name) => {
    const raw = String(formData.get(name) ?? '').trim();
    if (!raw) return null;
    const v = Number(raw);
    return Number.isInteger(v) && v > 0 ? v : NaN;
  };
  const maxUses = optInt('maxUses');
  const maxUsesPerEmail = optInt('maxUsesPerEmail');
  if (Number.isNaN(maxUses) || Number.isNaN(maxUsesPerEmail)) {
    return { error: 'Usage limits must be whole numbers above 0, or left blank.' };
  }
  const expiresRaw = String(formData.get('expiresAt') ?? '').trim();
  // datetime-local has no zone; the admin means India time.
  const expiresAt = expiresRaw ? new Date(`${expiresRaw}:00+05:30`) : null;
  if (expiresAt && (Number.isNaN(expiresAt.getTime()) || expiresAt <= new Date())) {
    return { error: 'Expiry must be a future date.' };
  }
  if (!Number.isInteger(minOrderPaise) || minOrderPaise < 0) {
    return { error: 'Minimum order must be a number.' };
  }

  const supabase = createServiceClient();
  const { error } = await supabase.from('coupons').insert({
    code,
    type,
    value,
    min_order_paise: minOrderPaise,
    max_uses: maxUses,
    max_uses_per_email: maxUsesPerEmail,
    expires_at: expiresAt ? expiresAt.toISOString() : null,
    active: true,
  });

  if (error) {
    if (error.code === '23505') return { error: `Coupon ${code} already exists.` };
    console.error('[createCoupon]', error.message);
    return { error: 'Could not create the coupon.' };
  }

  await audit(admin, 'coupon.create', {
    targetType: 'coupon',
    targetId: code,
    detail: { type, value, min_order_paise: minOrderPaise, max_uses: maxUses, max_uses_per_email: maxUsesPerEmail, expires_at: expiresAt },
  });

  revalidatePath('/admin/coupons');
  return { ok: true };
}

export async function toggleCoupon(_prev, formData) {
  const admin = await requireAdmin();
  const code = String(formData.get('code') ?? '');
  const active = formData.get('active') === 'true';

  const supabase = createServiceClient();
  const { error } = await supabase.from('coupons').update({ active }).eq('code', code);
  if (error) {
    console.error('[toggleCoupon]', error.message);
    return { error: 'Could not update the coupon.' };
  }

  await audit(admin, active ? 'coupon.enable' : 'coupon.disable', {
    targetType: 'coupon',
    targetId: code,
  });

  revalidatePath('/admin/coupons');
  return { ok: true };
}
