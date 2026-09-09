/**
 * Product form validation tests.
 *
 * Two categories matter most here:
 *   - money, because a hundredfold error is a real order at the wrong price;
 *   - image URLs, because the value lands in an <img src> on the storefront and
 *     a javascript:/data: scheme there is stored XSS.
 */
import {
  parseRupees,
  parseImageUrl,
  parseStockQty,
  parseSize,
  parseProductFields,
  parseVariantRows,
  skuFor,
  ValidationError,
} from '../product-input.js';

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
    if (err instanceof ValidationError) {
      console.log(`PASS  ${label}`);
      passed += 1;
    } else {
      console.error(`FAIL  ${label} (threw ${err.name}, not ValidationError: ${err.message})`);
      failed += 1;
    }
  }
}

/** Minimal FormData stand-in built from an object. */
function fd(obj) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.append(k, v);
  return f;
}

const VALID_PRODUCT = {
  name: 'Oversized Tee',
  category: 'Tees',
  collection: 'Drop 01',
  price: '1899',
  imageUrl: '/images/tee.png',
};

console.log('--- parseRupees ---');
eq('converts whole rupees to paise', parseRupees('1899', 'Price'), 189900);
eq('rounds rather than truncating', parseRupees('19.99', 'Price'), 1999);
eq('handles a value that floats badly', parseRupees('0.07', 'Price'), 7);
eq('accepts zero', parseRupees('0', 'Price'), 0);
eq('tolerates surrounding whitespace', parseRupees('  1899  ', 'Price'), 189900);
rejects('rejects a blank value', () => parseRupees('', 'Price'));
rejects('rejects a non-number', () => parseRupees('abc', 'Price'));
rejects('rejects a negative', () => parseRupees('-5', 'Price'));
rejects('rejects Infinity', () => parseRupees('Infinity', 'Price'));

console.log('\n--- parseImageUrl (XSS boundary) ---');
eq('accepts a local path', parseImageUrl('/images/tee.png'), '/images/tee.png');
eq('accepts https', parseImageUrl('https://cdn.example.com/a.png'), 'https://cdn.example.com/a.png');
eq('accepts http', parseImageUrl('http://cdn.example.com/a.png'), 'http://cdn.example.com/a.png');
rejects('rejects javascript:', () => parseImageUrl('javascript:alert(1)'));
rejects('rejects JavaScript: with mixed case', () => parseImageUrl('JaVaScRiPt:alert(1)'));
rejects('rejects a data: URI', () => parseImageUrl('data:text/html;base64,PHNjcmlwdD4='));
rejects('rejects vbscript:', () => parseImageUrl('vbscript:msgbox(1)'));
rejects('rejects file:', () => parseImageUrl('file:///etc/passwd'));
rejects('rejects a protocol-relative URL', () => parseImageUrl('//evil.example/x.png'));
rejects('rejects a bare word', () => parseImageUrl('not a url'));
rejects('rejects blank when required', () => parseImageUrl(''));
eq('allows blank when optional', parseImageUrl('', { required: false }), '');

console.log('\n--- parseStockQty ---');
eq('parses a count', parseStockQty('10'), 10);
eq('accepts zero', parseStockQty('0'), 0);
eq('treats blank as zero', parseStockQty(''), 0);
rejects('rejects a fraction', () => parseStockQty('1.5'));
rejects('rejects a negative', () => parseStockQty('-1'));
rejects('rejects a non-number', () => parseStockQty('abc'));
rejects('rejects an implausible quantity', () => parseStockQty('99999999'));

console.log('\n--- parseSize ---');
eq('accepts a plain size', parseSize('XL'), 'XL');
eq('accepts a numeric size', parseSize('42'), '42');
eq('trims', parseSize('  M  '), 'M');
rejects('rejects blank', () => parseSize('   '));
rejects('rejects a tag', () => parseSize('<script>'));
rejects('rejects an over-long label', () => parseSize('X'.repeat(20)));

console.log('\n--- parseProductFields ---');
{
  const p = parseProductFields(fd(VALID_PRODUCT));
  eq('price reaches the row as paise', p.price_paise, 189900);
  eq('compare-at defaults to null', p.compare_at_paise, null);
  eq('badge defaults to null, not empty string', p.badge, null);
  eq('active is false when the checkbox is absent', p.active, false);
  eq('rating defaults to 0 tenths', p.rating_tenths, 0);
}
{
  const p = parseProductFields(fd({ ...VALID_PRODUCT, active: 'on', bestSeller: 'on', trending: 'on', rating: '4.5' }));
  eq('active reads the checkbox', p.active, true);
  eq('best_seller reads the checkbox', p.best_seller, true);
  eq('trending reads the checkbox', p.trending, true);
  eq('rating is stored as tenths', p.rating_tenths, 45);
}
rejects('rejects a missing name', () => parseProductFields(fd({ ...VALID_PRODUCT, name: '' })));
rejects('rejects a missing category', () => parseProductFields(fd({ ...VALID_PRODUCT, category: '' })));
rejects('rejects a missing collection', () => parseProductFields(fd({ ...VALID_PRODUCT, collection: '' })));
rejects('rejects a sub-rupee price', () => parseProductFields(fd({ ...VALID_PRODUCT, price: '0.5' })));
rejects(
  'rejects a compare-at at or below the price',
  () => parseProductFields(fd({ ...VALID_PRODUCT, compareAt: '1899' })),
);
rejects('rejects a rating above 5', () => parseProductFields(fd({ ...VALID_PRODUCT, rating: '6' })));
rejects('rejects a javascript: image', () => parseProductFields(fd({ ...VALID_PRODUCT, imageUrl: 'javascript:alert(1)' })));

console.log('\n--- parseVariantRows ---');
{
  const rows = parseVariantRows(
    fd({
      variant_id_0: 'uuid-a',
      variant_size_0: 'S',
      variant_stock_0: '5',
      variant_id_1: '',
      variant_size_1: 'M',
      variant_stock_1: '3',
    }),
  );
  eq('returns one row per filled size', rows.length, 2);
  eq('keeps the existing row id', rows[0].id, 'uuid-a');
  eq('a new row has a null id', rows[1].id, null);
  eq('stock is parsed', rows[1].stock_qty, 3);
}
{
  const rows = parseVariantRows(
    fd({
      variant_id_0: 'uuid-a',
      variant_size_0: '',
      variant_stock_0: '5',
      variant_id_1: '',
      variant_size_1: 'M',
      variant_stock_1: '3',
    }),
  );
  const deleted = rows.filter((r) => r.deleted);
  eq('a blanked size marks the row deleted', deleted.length, 1);
  eq('the deleted row carries its id', deleted[0].id, 'uuid-a');
}
{
  const rows = parseVariantRows(
    fd({
      variant_id_0: '',
      variant_size_0: '',
      variant_stock_0: '',
      variant_id_1: '',
      variant_size_1: 'M',
      variant_stock_1: '3',
    }),
  );
  eq('an untouched blank row is ignored entirely', rows.length, 1);
}
rejects(
  'rejects duplicate sizes rather than hitting the unique constraint',
  () => parseVariantRows(fd({ variant_size_0: 'M', variant_stock_0: '1', variant_size_1: 'M', variant_stock_1: '2' })),
);
rejects(
  'treats differently-cased duplicates as duplicates',
  () => parseVariantRows(fd({ variant_size_0: 'm', variant_stock_0: '1', variant_size_1: 'M', variant_stock_1: '2' })),
);
rejects(
  'refuses to leave a product with no sizes',
  () => parseVariantRows(fd({ variant_id_0: 'uuid-a', variant_size_0: '', variant_stock_0: '0' })),
);
rejects(
  'a bad quantity rejects the whole submission',
  () => parseVariantRows(fd({ variant_size_0: 'S', variant_stock_0: '5', variant_size_1: 'M', variant_stock_1: '-1' })),
);

console.log('\n--- skuFor ---');
eq('builds a slug-scoped sku', skuFor('oversized-tee', 'XL'), 'oversized-tee-xl');
eq('normalises a spaced size', skuFor('tee', 'One Size'), 'tee-one-size');
eq('normalises a slashed size', skuFor('tee', 'S/M'), 'tee-s-m');

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
