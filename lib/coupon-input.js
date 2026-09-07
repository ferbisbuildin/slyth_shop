/**
 * Coupon form parsing and validation.
 *
 * Shared by create and update so the rules cannot drift. Pure -- no database,
 * no `server-only` -- so it is unit testable.
 *
 * The unit trap this guards: a PERCENT coupon's `value` is a whole percent
 * (1-100), a FIXED coupon's `value` is paise. Two units in one column is a
 * loaded gun, so the conversion happens exactly once, here.
 */

import { rupeesToPaise, assertPaise } from './money.js';

export class CouponError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CouponError';
  }
}

/** PhonePe-safe and human-typable: the same class the DB CHECK enforces. */
const CODE_RE = /^[A-Z0-9_-]{3,20}$/;

/**
 * Parse the coupon form.
 *
 * `mode` is 'create' or 'update'. The code is immutable on update -- it is the
 * primary key and orders reference it, so renaming one would orphan history.
 */
export function parseCouponFields(formData, { mode = 'create' } = {}) {
  const code = String(formData.get('code') ?? '').trim().toUpperCase();
  if (!CODE_RE.test(code)) {
    throw new CouponError('Code must be 3–20 characters: letters, numbers, _ or -.');
  }

  const type = String(formData.get('type') ?? '');
  if (type !== 'PERCENT' && type !== 'FIXED') {
    throw new CouponError('Choose a discount type.');
  }

  const rawValue = String(formData.get('value') ?? '').trim();
  const n = Number(rawValue);
  if (!Number.isFinite(n) || n <= 0) {
    throw new CouponError('Enter a positive discount value.');
  }

  let value;
  if (type === 'PERCENT') {
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      throw new CouponError('A percentage must be a whole number between 1 and 100.');
    }
    value = n;
  } else {
    try {
      value = assertPaise(rupeesToPaise(n), 'Discount');
    } catch {
      throw new CouponError('That is not a valid discount amount.');
    }
  }

  const rawMin = String(formData.get('minOrder') ?? '').trim();
  let minOrderPaise = 0;
  if (rawMin) {
    const m = Number(rawMin);
    if (!Number.isFinite(m) || m < 0) throw new CouponError('Minimum order must be a number.');
    try {
      minOrderPaise = assertPaise(rupeesToPaise(m), 'Minimum order');
    } catch {
      throw new CouponError('That is not a valid minimum order.');
    }
  }

  // A FIXED coupon worth more than the minimum order is a free-money bug: with
  // no minimum, ₹500 off lets someone buy a ₹200 item and be owed ₹300. The
  // discount is clamped to the subtotal at checkout, so nothing is actually
  // paid out -- but the coupon is still almost certainly a typo.
  if (type === 'FIXED' && minOrderPaise > 0 && value > minOrderPaise) {
    throw new CouponError(
      'A fixed discount larger than the minimum order makes the order free. ' +
        'Raise the minimum order, or lower the discount.',
    );
  }

  const expiresRaw = String(formData.get('expiresAt') ?? '').trim();
  let expiresAt = null;
  if (expiresRaw) {
    const d = new Date(expiresRaw);
    if (Number.isNaN(d.getTime())) throw new CouponError('That expiry date is not valid.');
    expiresAt = d.toISOString();
  }

  const limitRaw = String(formData.get('maxRedemptions') ?? '').trim();
  let maxRedemptions = null;
  if (limitRaw) {
    const l = Number(limitRaw);
    if (!Number.isInteger(l) || l < 1) {
      throw new CouponError('The usage limit must be a whole number of at least 1.');
    }
    maxRedemptions = l;
  }

  const fields = {
    type,
    value,
    min_order_paise: minOrderPaise,
    expires_at: expiresAt,
    max_redemptions: maxRedemptions,
    description: String(formData.get('description') ?? '').trim().slice(0, 200),
  };

  // `active` is only meaningful on update; a new coupon is always created
  // active, and the list has a toggle for turning one off.
  if (mode === 'update') {
    fields.active = formData.get('active') === 'on';
  } else {
    fields.code = code;
    fields.active = true;
  }

  return { code, fields };
}

/**
 * Whether a coupon can still be redeemed, and why not.
 *
 * Mirrors the WHERE clause of redeem_coupon (migration 0012). Kept in step with
 * it deliberately: this one produces a sentence, that one produces the guard.
 */
export function couponStatus(coupon, now = new Date()) {
  if (!coupon.active) return { usable: false, reason: 'Disabled' };
  if (coupon.expires_at && new Date(coupon.expires_at) <= now) {
    return { usable: false, reason: 'Expired' };
  }
  if (
    coupon.max_redemptions != null &&
    Number(coupon.times_redeemed ?? 0) >= Number(coupon.max_redemptions)
  ) {
    return { usable: false, reason: 'Limit reached' };
  }
  return { usable: true, reason: null };
}
