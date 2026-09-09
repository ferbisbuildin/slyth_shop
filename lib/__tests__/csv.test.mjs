/**
 * CSV generation.
 *
 * The export contains customer-supplied text -- names, addresses, order notes --
 * and lands in a spreadsheet on the shop owner's machine. Two failures matter:
 *
 *   1. Bad quoting shifts columns, so an address with a comma silently
 *      corrupts every field after it.
 *   2. Formula injection: a spreadsheet evaluates a cell starting `=`, `+`,
 *      `-` or `@`. A customer named `=HYPERLINK(...)` has planted code that
 *      runs when the export is opened.
 */
import { csvField, toCsv, paiseToCsvAmount, toCsvDate, csvFilename } from '../csv.js';

let passed = 0;
let failed = 0;

function eq(label, actual, expected) {
  if (actual === expected) {
    console.log(`PASS  ${label}`);
    passed += 1;
  } else {
    console.error(`FAIL  ${label}\n      expected ${JSON.stringify(expected)}\n      got      ${JSON.stringify(actual)}`);
    failed += 1;
  }
}

console.log('--- csvField: RFC 4180 quoting ---');
eq('a plain value is unquoted', csvField('Tee'), 'Tee');
eq('a comma forces quoting', csvField('12, MG Road'), '"12, MG Road"');
eq('a quote is doubled and wrapped', csvField('say "hi"'), '"say ""hi"""');
eq('a newline forces quoting', csvField('line1\nline2'), '"line1\nline2"');
eq('a carriage return forces quoting', csvField('a\r\nb'), '"a\r\nb"');
eq('null becomes empty', csvField(null), '');
eq('undefined becomes empty', csvField(undefined), '');
eq('zero is not treated as empty', csvField(0), '0');
eq('false is rendered, not dropped', csvField(false), 'false');

console.log('\n--- csvField: formula injection ---');
eq('an = formula is neutralised', csvField('=1+1'), "'=1+1");
eq('a + formula is neutralised', csvField('+1+1'), "'+1+1");
eq('a - formula is neutralised', csvField('-1+1'), "'-1+1");
eq('an @ formula is neutralised', csvField('@SUM(A1)'), "'@SUM(A1)");
eq('a tab lead is neutralised', csvField('\tcmd'), "'\tcmd");
eq(
  'the classic HYPERLINK payload is neutralised AND quoted',
  csvField('=HYPERLINK("http://evil","Click")'),
  '"\'=HYPERLINK(""http://evil"",""Click"")"',
);
// No comma, quote or newline in this one, so it needs the formula prefix but
// not RFC 4180 wrapping.
eq(
  'a DDE payload is neutralised',
  csvField('=cmd|\' /C calc\'!A0'),
  "'=cmd|' /C calc'!A0",
);
eq('a legitimate phone number survives, quoted as text', csvField('+919876543210'), "'+919876543210");
eq('an equals sign mid-string is not a formula', csvField('size=XL'), 'size=XL');
eq('a minus mid-string is untouched', csvField('slyth-tee'), 'slyth-tee');

console.log('\n--- toCsv ---');
{
  const rows = [
    { id: 'A1', name: 'Tee', total: 100 },
    { id: 'A2', name: 'Hoodie, black', total: 200 },
  ];
  const cols = [
    { key: 'id', label: 'Order ID' },
    { key: 'name', label: 'Product' },
    { key: 'total', label: 'Total' },
  ];
  const csv = toCsv(rows, cols);
  const lines = csv.split('\r\n');

  eq('emits a header row', lines[0], 'Order ID,Product,Total');
  eq('one line per row plus the header', lines.length, 3);
  eq('quotes a field containing a comma', lines[2], 'A2,"Hoodie, black",200');
  eq('uses CRLF line endings', csv.includes('\r\n'), true);
}
{
  const csv = toCsv([], [{ key: 'a', label: 'A' }]);
  eq('an empty export is still a valid one-line file', csv, 'A');
}
{
  // A getter is how a nested value reaches a column.
  const rows = [{ shipping: { city: 'Mumbai' } }];
  const csv = toCsv(rows, [{ key: 'city', label: 'City', get: (r) => r.shipping?.city }]);
  eq('a column getter is used', csv.split('\r\n')[1], 'Mumbai');
}
{
  const rows = [{ note: null }];
  const csv = toCsv(rows, [{ key: 'note', label: 'Note' }]);
  eq('a null cell is empty, not "null"', csv.split('\r\n')[1], '');
}

console.log('\n--- paiseToCsvAmount ---');
eq('renders rupees with two decimals', paiseToCsvAmount(189900), '1899.00');
eq('keeps the paise part', paiseToCsvAmount(189999), '1899.99');
eq('pads a single paisa', paiseToCsvAmount(7), '0.07');
eq('zero', paiseToCsvAmount(0), '0.00');
eq('handles a bigint returned as a string', paiseToCsvAmount('189900'), '1899.00');
eq('a negative amount keeps its sign', paiseToCsvAmount(-500), '-5.00');
eq('a non-number is empty rather than NaN', paiseToCsvAmount('abc'), '');
eq('null is empty', paiseToCsvAmount(null), '');
eq('no currency symbol, so SUM still works', /[₹,]/.test(paiseToCsvAmount(1234567)), false);

console.log('\n--- toCsvDate ---');
eq('formats as ISO 8601', toCsvDate('2026-01-15T10:30:00.000Z'), '2026-01-15T10:30:00.000Z');
eq('empty for null', toCsvDate(null), '');
eq('empty for an unparseable value', toCsvDate('not a date'), '');

console.log('\n--- csvFilename ---');
{
  const name = csvFilename('slyth-orders', new Date('2026-01-15T10:30:45.000Z'));
  eq('carries the prefix', name.startsWith('slyth-orders-'), true);
  eq('ends in .csv', name.endsWith('.csv'), true);
  eq('contains no character illegal in a filename', /[:<>"/\\|?*]/.test(name), false);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
