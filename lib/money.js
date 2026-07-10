/**
 * Money handling. Paise only.
 *
 * Every monetary value in this codebase is an integer number of paise, held in
 * a JS `number`. Never a float of rupees, never a string, never a Decimal.
 *
 * Why: 0.1 + 0.2 !== 0.3 in IEEE-754. A cart of three ₹19.99 items summed as
 * rupees produces 59.970000000000006. Rounded at the wrong moment, the customer
 * is charged a paisa too much or too little, and the ledger stops balancing.
 * Integers have no such failure mode.
 *
 * Safety: Number.MAX_SAFE_INTEGER is 9,007,199,254,740,991 paise, i.e. about
 * ₹90 trillion. Integer arithmetic below that bound is exact. An apparel store
 * will not reach it, and `assertPaise` rejects anything that tries.
 *
 * PhonePe's `amount` field is paise with a documented minimum of 100 (₹1), so
 * values here pass to the gateway unconverted.
 */

/** Paise in one rupee. */
export const PAISE_PER_RUPEE = 100;

/** PhonePe rejects any payment below ₹1. */
export const MIN_CHARGEABLE_PAISE = 100;

/**
 * Throw unless `value` is a safe, non-negative integer count of paise.
 *
 * Call this at every trust boundary: request bodies, gateway responses, and
 * anything read from a column you have not personally constrained. A fractional
 * paise means someone upstream did float arithmetic, and the correct response
 * is to fail loudly rather than silently round.
 */
export function assertPaise(value, label = 'amount') {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`${label} must be a finite number, got ${typeof value}: ${value}`);
  }
  if (!Number.isInteger(value)) {
    throw new RangeError(
      `${label} must be an integer number of paise, got ${value}. ` +
        'A fractional value means rupee floats leaked in somewhere upstream.',
    );
  }
  if (value < 0) {
    throw new RangeError(`${label} must not be negative, got ${value}`);
  }
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label} exceeds Number.MAX_SAFE_INTEGER: ${value}`);
  }
  return value;
}

/**
 * Convert rupees to paise. Use only at the edge, when ingesting a
 * human-authored figure such as a seed file or an admin form.
 *
 * Rounds to the nearest paise, because `19.99 * 100` is 1998.9999999999998 and
 * truncation would lose a paisa on a large fraction of realistic prices.
 */
export function rupeesToPaise(rupees) {
  if (typeof rupees !== 'number' || !Number.isFinite(rupees)) {
    throw new TypeError(`rupees must be a finite number, got ${rupees}`);
  }
  return Math.round(rupees * PAISE_PER_RUPEE);
}

/** Exact when |paise| < 2^53. Lossy beyond, which `assertPaise` prevents. */
export function paiseToRupees(paise) {
  assertPaise(paise);
  return paise / PAISE_PER_RUPEE;
}

/**
 * Render paise as Indian currency: 189900 -> "₹1,899".
 *
 * Uses the en-IN lakh/crore grouping (₹1,23,456), not the Western
 * three-digit grouping, because the store sells in India.
 *
 * Whole rupees are shown without decimals; a non-zero paise remainder shows
 * two. "₹1,899" reads better than "₹1,899.00", and "₹1,899.50" must not
 * silently render as "₹1,900".
 */
export function formatPaise(paise) {
  assertPaise(paise);
  const hasRemainder = paise % PAISE_PER_RUPEE !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasRemainder ? 2 : 0,
    maximumFractionDigits: hasRemainder ? 2 : 0,
  }).format(paise / PAISE_PER_RUPEE);
}

/** Sum line totals. Returns 0 for an empty cart. */
export function sumPaise(values) {
  return values.reduce((acc, v) => acc + assertPaise(v), 0);
}

/** qty * unit price, both integers, so the product is exact. */
export function lineTotalPaise(unitPricePaise, qty) {
  assertPaise(unitPricePaise, 'unitPricePaise');
  if (!Number.isInteger(qty) || qty < 1) {
    throw new RangeError(`qty must be a positive integer, got ${qty}`);
  }
  return assertPaise(unitPricePaise * qty, 'lineTotal');
}

/**
 * Discount for a coupon, in paise, clamped to the subtotal.
 *
 * A percentage discount rounds *down* (`Math.floor`), so rounding favours the
 * merchant by at most one paisa and a 100%-off coupon still lands exactly on
 * zero. Clamping matters: a ₹500 fixed-value coupon on a ₹300 cart must yield
 * ₹300 off, never a negative total.
 */
export function discountPaise(subtotalPaise, coupon) {
  assertPaise(subtotalPaise, 'subtotalPaise');
  if (!coupon) return 0;

  const { type, value } = coupon;

  if (type === 'PERCENT') {
    if (!Number.isInteger(value) || value < 1 || value > 100) {
      throw new RangeError(`percent coupon value must be 1..100, got ${value}`);
    }
    return Math.min(Math.floor((subtotalPaise * value) / 100), subtotalPaise);
  }

  if (type === 'FIXED') {
    assertPaise(value, 'coupon.value');
    return Math.min(value, subtotalPaise);
  }

  throw new Error(`unknown coupon type: ${type}`);
}

/**
 * The single place an order total is computed.
 *
 * Mirrors the `total_is_consistent` CHECK constraint on `orders`. If these two
 * ever disagree, the insert fails rather than persisting a wrong total -- the
 * database is the backstop, this function is the intent.
 */
export function orderTotalPaise({ subtotalPaise, discountPaise: discount = 0, shippingPaise = 0 }) {
  assertPaise(subtotalPaise, 'subtotalPaise');
  assertPaise(discount, 'discountPaise');
  assertPaise(shippingPaise, 'shippingPaise');

  if (discount > subtotalPaise) {
    throw new RangeError(`discount ${discount} exceeds subtotal ${subtotalPaise}`);
  }
  return subtotalPaise - discount + shippingPaise;
}

/** PhonePe rejects amounts under ₹1. Check before calling create-payment. */
export function isChargeable(paise) {
  assertPaise(paise);
  return paise >= MIN_CHARGEABLE_PAISE;
}
