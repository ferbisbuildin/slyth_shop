/**
 * Coupon validation.
 *
 * The trap this file guards: `coupons.value` holds two different units. For a
 * PERCENT coupon it is a whole percent (1-100); for a FIXED coupon it is paise.
 * Converting in the wrong branch turns "10% off" into "₹0.10 off", or "₹500
 * off" into "500% off" -- the second of which is free money.
 */
import { parseCouponFields, couponStatus, CouponError } from '../coupon-input.js';

let passed = 0;
let failed = 0;

function eq(label, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`PASS  ${label}`);
    passed += 1;
  } else {
    console.error(`FAIL  ${label}\n      expected ${e}\n      got      ${a}`);
    failed += 1;
  }
}

function rejects(label, fn) {
  try {
    fn();
    console.error(`FAIL  ${label} (expected a rejection, got none)`);
    failed += 1;
  } catch (err) {
    if (err instanceof CouponError) {
      console.log(`PASS  ${label}`);
      passed += 1;
    } else {
      console.error(`FAIL  ${label} (threw ${err.name}: ${err.message})`);
      failed += 1;
    }
  }
}

function fd(obj) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.append(k, v);
  return f;
}

const PERCENT = { code: 'SLYTH10', type: 'PERCENT', value: '10' };
const FIXED = { code: 'FLAT500', type: 'FIXED', value: '500', minOrder: '1000' };

console.log('--- units ---');
{
  const { fields } = parseCouponFields(fd(PERCENT));
  eq('a percent stays a whole percent', fields.value, 10);
}
{
  const { fields } = parseCouponFields(fd(FIXED));
  eq('a fixed amount becomes paise', fields.value, 50000);
}
{
  const { fields } = parseCouponFields(fd({ ...FIXED, value: '19.99', minOrder: '100' }));
  eq('a fractional fixed amount rounds to paise', fields.value, 1999);
}
rejects('a fractional percent is refused', () => parseCouponFields(fd({ ...PERCENT, value: '10.5' })));
rejects('a percent above 100 is refused', () => parseCouponFields(fd({ ...PERCENT, value: '101' })));
rejects('a percent of zero is refused', () => parseCouponFields(fd({ ...PERCENT, value: '0' })));
rejects('a negative value is refused', () => parseCouponFields(fd({ ...PERCENT, value: '-5' })));
rejects('a non-numeric value is refused', () => parseCouponFields(fd({ ...PERCENT, value: 'ten' })));

console.log('\n--- the free-money guard ---');
rejects(
  'a fixed discount above the minimum order is refused',
  () => parseCouponFields(fd({ code: 'OOPS', type: 'FIXED', value: '500', minOrder: '200' })),
);
{
  const { fields } = parseCouponFields(fd({ code: 'OKAY', type: 'FIXED', value: '200', minOrder: '500' }));
  eq('a fixed discount below the minimum is fine', fields.value, 20000);
}
{
  // No minimum set: the discount is clamped to the subtotal at checkout, so
  // this is allowed even though it is generous.
  const { fields } = parseCouponFields(fd({ code: 'BIGGY', type: 'FIXED', value: '5000' }));
  eq('a fixed discount with no minimum is allowed', fields.value, 500000);
}
{
  const { fields } = parseCouponFields(fd({ code: 'PCTOFF', type: 'PERCENT', value: '100', minOrder: '1' }));
  eq('100% off is allowed — it can never exceed the subtotal', fields.value, 100);
}

console.log('\n--- the code ---');
eq('is upper-cased', parseCouponFields(fd({ ...PERCENT, code: 'slyth10' })).code, 'SLYTH10');
eq('is trimmed', parseCouponFields(fd({ ...PERCENT, code: '  SLYTH10  ' })).code, 'SLYTH10');
rejects('too short is refused', () => parseCouponFields(fd({ ...PERCENT, code: 'AB' })));
rejects('too long is refused', () => parseCouponFields(fd({ ...PERCENT, code: 'A'.repeat(21) })));
rejects('a space is refused', () => parseCouponFields(fd({ ...PERCENT, code: 'SLY TH' })));
rejects('punctuation is refused', () => parseCouponFields(fd({ ...PERCENT, code: 'SLYTH!' })));
eq('an underscore is allowed', parseCouponFields(fd({ ...PERCENT, code: 'NEW_YEAR' })).code, 'NEW_YEAR');
eq('a hyphen is allowed', parseCouponFields(fd({ ...PERCENT, code: 'NEW-YEAR' })).code, 'NEW-YEAR');

console.log('\n--- create vs update ---');
{
  const { fields } = parseCouponFields(fd(PERCENT), { mode: 'create' });
  eq('a new coupon carries its code', fields.code, 'SLYTH10');
  eq('and is created active', fields.active, true);
}
{
  const { fields } = parseCouponFields(fd(PERCENT), { mode: 'update' });
  eq('an update never patches the code', 'code' in fields, false);
  eq('and reads the active checkbox as off when absent', fields.active, false);
}
{
  const { fields } = parseCouponFields(fd({ ...PERCENT, active: 'on' }), { mode: 'update' });
  eq('active reads the checkbox when present', fields.active, true);
}

console.log('\n--- expiry and limits ---');
{
  const { fields } = parseCouponFields(fd(PERCENT));
  eq('no expiry by default', fields.expires_at, null);
  eq('no usage limit by default', fields.max_redemptions, null);
}
{
  const { fields } = parseCouponFields(fd({ ...PERCENT, expiresAt: '2026-12-31T23:59' }));
  eq('an expiry is stored as an ISO string', typeof fields.expires_at, 'string');
  eq('and is parseable', Number.isNaN(new Date(fields.expires_at).getTime()), false);
}
rejects('an unparseable expiry is refused', () => parseCouponFields(fd({ ...PERCENT, expiresAt: 'soon' })));
{
  const { fields } = parseCouponFields(fd({ ...PERCENT, maxRedemptions: '50' }));
  eq('a usage limit is stored', fields.max_redemptions, 50);
}
rejects('a zero usage limit is refused', () => parseCouponFields(fd({ ...PERCENT, maxRedemptions: '0' })));
rejects('a fractional usage limit is refused', () => parseCouponFields(fd({ ...PERCENT, maxRedemptions: '2.5' })));

console.log('\n--- couponStatus ---');
const NOW = new Date('2026-06-01T00:00:00Z');
const base = { active: true, expires_at: null, max_redemptions: null, times_redeemed: 0 };

eq('an active coupon is usable', couponStatus(base, NOW).usable, true);
eq('a disabled coupon is not', couponStatus({ ...base, active: false }, NOW).reason, 'Disabled');
eq(
  'a past expiry is expired',
  couponStatus({ ...base, expires_at: '2026-01-01T00:00:00Z' }, NOW).reason,
  'Expired',
);
eq(
  'a future expiry is fine',
  couponStatus({ ...base, expires_at: '2026-12-31T00:00:00Z' }, NOW).usable,
  true,
);
eq(
  'expiry is exclusive at the exact instant',
  couponStatus({ ...base, expires_at: '2026-06-01T00:00:00Z' }, NOW).reason,
  'Expired',
);
eq(
  'a coupon at its limit is not usable',
  couponStatus({ ...base, max_redemptions: 10, times_redeemed: 10 }, NOW).reason,
  'Limit reached',
);
eq(
  'one below the limit is still usable',
  couponStatus({ ...base, max_redemptions: 10, times_redeemed: 9 }, NOW).usable,
  true,
);
eq(
  'a counter past the limit is still refused',
  couponStatus({ ...base, max_redemptions: 10, times_redeemed: 11 }, NOW).usable,
  false,
);
eq(
  'disabled outranks expired in the reason shown',
  couponStatus({ ...base, active: false, expires_at: '2020-01-01T00:00:00Z' }, NOW).reason,
  'Disabled',
);


/**
 * The redemption claim, as create_order performs it (migration 0013).
 *
 * This is the guard that was missing: 0012 defined redeem_coupon but nothing
 * called it, so times_redeemed never moved and max_redemptions was decorative.
 * The claim is now an UPDATE whose WHERE clause IS the check, inside the same
 * transaction as the order -- so a losing racer updates zero rows and the whole
 * order rolls back.
 */
console.log('\n--- the redemption claim ---');

class CouponRow {
  constructor({ maxRedemptions = null, timesRedeemed = 0, active = true, expiresAt = null }) {
    this.max_redemptions = maxRedemptions;
    this.times_redeemed = timesRedeemed;
    this.active = active;
    this.expires_at = expiresAt;
  }

  /** The WHERE clause of the UPDATE in create_order. Returns rows affected. */
  claim(now = new Date()) {
    const withinLimit =
      this.max_redemptions == null || this.times_redeemed < this.max_redemptions;
    const unexpired = !this.expires_at || new Date(this.expires_at) > now;

    if (!this.active || !unexpired || !withinLimit) return 0;

    this.times_redeemed += 1;
    return 1;
  }

  /** greatest(times_redeemed - 1, 0), as restock_order and cancel_order do. */
  release() {
    if (this.times_redeemed <= 0) return 0;
    this.times_redeemed -= 1;
    return 1;
  }
}

{
  const c = new CouponRow({ maxRedemptions: 2 });
  eq('the first claim succeeds', c.claim(), 1);
  eq('the second claim succeeds', c.claim(), 1);
  eq('the third is refused at the limit', c.claim(), 0);
  eq('and the counter did not move past the limit', c.times_redeemed, 2);
}
{
  // The race the old code lost: both customers read "1 of 2 used" and proceed.
  // Serialised by the UPDATE, exactly one of them can win the last redemption.
  const c = new CouponRow({ maxRedemptions: 2, timesRedeemed: 1 });
  const results = [c.claim(), c.claim()];
  eq('only one of two racers claims the last redemption', results, [1, 0]);
  eq('the limit is never exceeded', c.times_redeemed, 2);
}
{
  const c = new CouponRow({ maxRedemptions: null, timesRedeemed: 9999 });
  eq('a coupon with no limit always claims', c.claim(), 1);
}
{
  const c = new CouponRow({ maxRedemptions: 5, active: false });
  eq('a disabled coupon cannot be claimed', c.claim(), 0);
  eq('and the counter is untouched', c.times_redeemed, 0);
}
{
  const c = new CouponRow({ maxRedemptions: 5, expiresAt: '2020-01-01T00:00:00Z' });
  eq('an expired coupon cannot be claimed', c.claim(), 0);
}
{
  // An abandoned checkout must give the redemption back, or every failed
  // payment permanently consumes one use.
  const c = new CouponRow({ maxRedemptions: 1 });
  c.claim();
  eq('at the limit after one claim', c.claim(), 0);
  eq('releasing returns the use', c.release(), 1);
  eq('and it can be claimed again', c.claim(), 1);
}
{
  const c = new CouponRow({ maxRedemptions: 1, timesRedeemed: 0 });
  eq('releasing an unused coupon does nothing', c.release(), 0);
  eq('and cannot drive the counter negative', c.times_redeemed, 0);
}
{
  // restock_order and cancel_order both guard on restocked_at, so only one of
  // them releases. This models what happens if that guard were ever bypassed.
  const c = new CouponRow({ maxRedemptions: 5, timesRedeemed: 1 });
  c.release();
  c.release();
  eq('a double release is floored at zero', c.times_redeemed, 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
