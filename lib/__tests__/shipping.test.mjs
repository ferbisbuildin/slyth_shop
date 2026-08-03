/**
 * Money rules shared by the cart, the checkout and the server.
 *
 * These constants used to be duplicated across three components and had
 * drifted -- the UI charged ₹149 shipping while the server charged ₹49, and
 * gift wrap was added to the displayed total but never charged. Both bugs are
 * invisible until a customer compares the figure on screen with their bank
 * statement, so they get tests.
 */

import assert from 'node:assert/strict';

import {
  shippingPaise,
  taxPaise,
  giftWrapPaise,
  GIFT_WRAP_PAISE,
  FREE_SHIPPING_THRESHOLD_PAISE,
  SHIPPING_FEE_PAISE,
  GST_RATE,
} from '../shipping.js';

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

console.log('--- shipping ---');

test('free at exactly the threshold', () => {
  // `>=`, matching the server. A strict `>` here was the original drift.
  assert.equal(shippingPaise(FREE_SHIPPING_THRESHOLD_PAISE), 0);
});

test('charged one paisa below the threshold', () => {
  assert.equal(shippingPaise(FREE_SHIPPING_THRESHOLD_PAISE - 1), SHIPPING_FEE_PAISE);
});

test('free above the threshold', () => {
  assert.equal(shippingPaise(FREE_SHIPPING_THRESHOLD_PAISE + 100000), 0);
});

test('no shipping on an empty basket', () => {
  assert.equal(shippingPaise(0), 0);
});

test('no shipping when a coupon zeroes the subtotal', () => {
  // A 100%-off coupon must not then add ₹49 of shipping to a ₹0 order.
  assert.equal(shippingPaise(-500), 0);
});

test('the fee is 4900 paise, not 14900', () => {
  // The product page advertised ₹149 while checkout charged ₹49.
  assert.equal(SHIPPING_FEE_PAISE, 4900);
});

console.log('\n--- tax ---');

test('GST is integer paise', () => {
  const t = taxPaise(189900);
  assert.ok(Number.isInteger(t), `expected an integer, got ${t}`);
});

test('GST matches the rate', () => {
  assert.equal(taxPaise(100000), Math.round(100000 * GST_RATE));
});

test('no tax on a zero or negative subtotal', () => {
  assert.equal(taxPaise(0), 0);
  assert.equal(taxPaise(-1000), 0);
});

test('rounds rather than truncating', () => {
  // 1999 * 0.05 = 99.95 -> 100, not 99.
  assert.equal(taxPaise(1999), 100);
});

console.log('\n--- gift wrap ---');

test('charged when selected', () => {
  assert.equal(giftWrapPaise(true), GIFT_WRAP_PAISE);
});

test('nothing when not selected', () => {
  assert.equal(giftWrapPaise(false), 0);
});

test('a missing flag costs nothing', () => {
  assert.equal(giftWrapPaise(undefined), 0);
});

test('the fee is a whole number of paise', () => {
  assert.ok(Number.isInteger(GIFT_WRAP_PAISE));
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
