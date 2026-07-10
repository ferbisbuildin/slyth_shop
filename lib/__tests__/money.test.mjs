import {
  assertPaise, rupeesToPaise, paiseToRupees, formatPaise,
  sumPaise, lineTotalPaise, discountPaise, orderTotalPaise,
  isChargeable, MIN_CHARGEABLE_PAISE,
} from '../money.js';

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = Object.is(got, want);
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) console.log(`        got ${JSON.stringify(got)}  want ${JSON.stringify(want)}`);
};
const throws = (name, fn) => {
  let threw = false;
  try { fn(); } catch { threw = true; }
  threw ? pass++ : fail++;
  console.log(`${threw ? 'PASS' : 'FAIL'}  ${name}${threw ? '' : '  (expected throw)'}`);
};

console.log('--- the float trap this module exists to prevent ---');
// 19.99 * 100 === 1998.9999999999998 in IEEE-754. Truncation loses a paisa.
eq('19.99 rupees -> 1999 paise (not 1998)', rupeesToPaise(19.99), 1999);
eq('0.1 + 0.2 problem: 3x 1999p sums exactly', sumPaise([1999, 1999, 1999]), 5997);
eq('naive float would give 59.970000000000006', 0.1 + 0.2 === 0.3, false);

console.log('\n--- assertPaise guards the trust boundary ---');
eq('accepts 0', assertPaise(0), 0);
eq('accepts 189900', assertPaise(189900), 189900);
throws('rejects fractional paise (float leaked in)', () => assertPaise(1998.9999999999998));
throws('rejects negative', () => assertPaise(-1));
throws('rejects NaN', () => assertPaise(NaN));
throws('rejects Infinity', () => assertPaise(Infinity));
throws('rejects string', () => assertPaise('1899'));
throws('rejects null', () => assertPaise(null));
throws('rejects beyond MAX_SAFE_INTEGER', () => assertPaise(Number.MAX_SAFE_INTEGER + 2));

console.log('\n--- rupee <-> paise round trip ---');
eq('1899 rupees -> 189900 paise', rupeesToPaise(1899), 189900);
eq('189900 paise -> 1899 rupees', paiseToRupees(189900), 1899);
eq('0.01 rupees -> 1 paisa', rupeesToPaise(0.01), 1);
eq('rounds 0.005 up to 1 paisa', rupeesToPaise(0.005), 1);

console.log('\n--- formatting: Indian lakh/crore grouping ---');
eq('189900p -> Rs1,899 no decimals', formatPaise(189900), '₹1,899');
eq('0p -> Rs0', formatPaise(0), '₹0');
eq('189950p -> shows .50 remainder', formatPaise(189950), '₹1,899.50');
// en-IN groups as 1,23,456 not 123,456
eq('12345600p -> lakh grouping', formatPaise(12345600), '₹1,23,456');
eq('100000000p -> Rs10,00,000', formatPaise(100000000), '₹10,00,000');

console.log('\n--- line totals ---');
eq('1899p x 3 = 5697p', lineTotalPaise(1899, 3), 5697);
eq('qty 1', lineTotalPaise(349900, 1), 349900);
throws('qty 0 rejected', () => lineTotalPaise(1899, 0));
throws('qty negative rejected', () => lineTotalPaise(1899, -1));
throws('qty fractional rejected', () => lineTotalPaise(1899, 1.5));

console.log('\n--- discounts ---');
eq('no coupon -> 0', discountPaise(100000, null), 0);
eq('10% of 100000p = 10000p', discountPaise(100000, { type: 'PERCENT', value: 10 }), 10000);
eq('100% lands exactly on subtotal', discountPaise(100000, { type: 'PERCENT', value: 100 }), 100000);
// 33% of 1999p = 659.67p -> floors to 659, favouring merchant by <1 paisa
eq('percent floors, never over-discounts', discountPaise(1999, { type: 'PERCENT', value: 33 }), 659);
eq('fixed 50000p off 100000p', discountPaise(100000, { type: 'FIXED', value: 50000 }), 50000);
eq('fixed CLAMPS: Rs500 coupon on Rs300 cart', discountPaise(30000, { type: 'FIXED', value: 50000 }), 30000);
throws('percent 0 rejected', () => discountPaise(1000, { type: 'PERCENT', value: 0 }));
throws('percent 101 rejected', () => discountPaise(1000, { type: 'PERCENT', value: 101 }));
throws('unknown type rejected', () => discountPaise(1000, { type: 'BOGO', value: 1 }));

console.log('\n--- order total mirrors the DB CHECK constraint ---');
eq('subtotal - discount + shipping',
   orderTotalPaise({ subtotalPaise: 100000, discountPaise: 10000, shippingPaise: 5000 }), 95000);
eq('defaults to no discount/shipping', orderTotalPaise({ subtotalPaise: 189900 }), 189900);
eq('100% off + shipping = shipping only',
   orderTotalPaise({ subtotalPaise: 100000, discountPaise: 100000, shippingPaise: 5000 }), 5000);
throws('discount > subtotal rejected (would go negative)',
   () => orderTotalPaise({ subtotalPaise: 1000, discountPaise: 2000 }));

console.log('\n--- PhonePe minimum ---');
eq('MIN_CHARGEABLE_PAISE is 100 (Rs1)', MIN_CHARGEABLE_PAISE, 100);
eq('99p not chargeable', isChargeable(99), false);
eq('100p chargeable', isChargeable(100), true);
eq('0p not chargeable', isChargeable(0), false);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
