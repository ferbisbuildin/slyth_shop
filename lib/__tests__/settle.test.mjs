/**
 * Settlement decision rules.
 *
 * lib/payments.js talks to Supabase, so rather than stand up a database this
 * extracts the pure decisions it makes -- may this order be settled at all, and
 * does the gateway's amount match what we are owed -- and tests those directly.
 * They are the two checks that decide whether goods ship for the wrong money.
 *
 * Kept deliberately in step with lib/payments.js: if SETTLEABLE or the amount
 * comparison changes there, these must change too.
 */

import assert from 'node:assert/strict';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL  ${name}\n      ${err.message}`);
    failed += 1;
  }
}

// --- mirrors of the rules in lib/payments.js -------------------------------

const SETTLEABLE = ['CREATED', 'PENDING_PAYMENT'];

/** Why settleOrder would refuse, or null when it would proceed. */
function refusalReason(order) {
  if (!order) return 'unknown_order';
  if (order.payment_method !== 'PHONEPE') return 'not_a_gateway_order';
  if (!SETTLEABLE.includes(order.status)) return 'already_settled';
  return null;
}

/** The amount gate: only an exact, finite match may be marked PAID. */
function amountMatches(claimedRaw, owedRaw) {
  const claimed = Number(claimedRaw);
  const owed = Number(owedRaw);
  return Number.isFinite(claimed) && claimed === owed;
}

// --- which orders may be settled -------------------------------------------

console.log('--- settleable states ---');

test('a CREATED PhonePe order settles', () => {
  assert.equal(refusalReason({ status: 'CREATED', payment_method: 'PHONEPE' }), null);
});

test('a PENDING_PAYMENT order settles', () => {
  assert.equal(refusalReason({ status: 'PENDING_PAYMENT', payment_method: 'PHONEPE' }), null);
});

test('an already-PAID order is a no-op, not a double credit', () => {
  // The common case: PhonePe delivers at least once, so the same COMPLETED
  // event arrives again after the return page already settled it.
  assert.equal(refusalReason({ status: 'PAID', payment_method: 'PHONEPE' }), 'already_settled');
});

test('a FULFILLED order cannot be re-settled', () => {
  assert.equal(refusalReason({ status: 'FULFILLED', payment_method: 'PHONEPE' }), 'already_settled');
});

test('a REFUNDED order cannot be flipped back to PAID', () => {
  assert.equal(refusalReason({ status: 'REFUNDED', payment_method: 'PHONEPE' }), 'already_settled');
});

test('a CANCELLED order cannot be settled', () => {
  assert.equal(refusalReason({ status: 'CANCELLED', payment_method: 'PHONEPE' }), 'already_settled');
});

test('a COD order is never settled by a gateway callback', () => {
  // A forged webhook naming a COD order's id must not mark it paid.
  assert.equal(refusalReason({ status: 'CREATED', payment_method: 'COD' }), 'not_a_gateway_order');
});

test('a confirmed COD order is refused too', () => {
  assert.equal(
    refusalReason({ status: 'COD_CONFIRMED', payment_method: 'COD' }),
    'not_a_gateway_order',
  );
});

test('an unknown order is refused', () => {
  assert.equal(refusalReason(null), 'unknown_order');
});

// --- the amount gate --------------------------------------------------------

console.log('\n--- amount verification ---');

test('an exact match passes', () => {
  assert.equal(amountMatches(189900, 189900), true);
});

test('a bigint returned as a string still matches', () => {
  // supabase-js can hand back a bigint column as "189900". Comparing that to
  // 189900 without coercion would make every settlement look like a mismatch.
  assert.equal(amountMatches(189900, '189900'), true);
});

test('underpayment is refused', () => {
  // The whole point: 1 paisa must not ship a GBP1,899 hoodie.
  assert.equal(amountMatches(100, 189900), false);
});

test('overpayment is refused', () => {
  // Not silently accepted -- an overpayment is a refund case for a human.
  assert.equal(amountMatches(200000, 189900), false);
});

test('a missing amount is refused, not waved through', () => {
  // A forged webhook that simply omits `amount` must not settle the order.
  assert.equal(amountMatches(undefined, 189900), false);
  assert.equal(amountMatches(null, 189900), false);
});

test('a non-numeric amount is refused', () => {
  assert.equal(amountMatches('not-a-number', 189900), false);
  assert.equal(amountMatches(NaN, 189900), false);
});

test('an empty string does not coerce to a free order', () => {
  // Number('') is 0, so an order genuinely totalling 0 would otherwise match.
  assert.equal(amountMatches('', 189900), false);
});

test('off-by-one paise is refused', () => {
  assert.equal(amountMatches(189899, 189900), false);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
