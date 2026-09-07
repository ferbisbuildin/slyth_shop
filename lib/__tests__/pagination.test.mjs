/**
 * Pagination arithmetic.
 *
 * The paging maths is small but every part of it is a classic off-by-one: a
 * range that overlaps between pages shows a row twice, one that gaps hides a
 * row entirely, and a pageCount that rounds the wrong way renders a final page
 * that is always empty.
 */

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

/** The clamping and range maths shared by listOrders / listProductsAdmin. */
function paging({ page, pageSize = 50, total }) {
  const size = Math.min(Math.max(Number(pageSize) || 50, 1), 200);
  const current = Math.max(Number(page) || 1, 1);
  const from = (current - 1) * size;
  return {
    size,
    page: current,
    from,
    to: from + size - 1,
    pageCount: Math.max(1, Math.ceil(total / size)),
  };
}

console.log('--- ranges ---');
eq('page 1 starts at 0', paging({ page: 1, total: 500 }).from, 0);
eq('page 1 ends at 49 for a page size of 50', paging({ page: 1, total: 500 }).to, 49);
eq('page 2 starts where page 1 ended, plus one', paging({ page: 2, total: 500 }).from, 50);
{
  // No overlap and no gap between consecutive pages: the property that decides
  // whether a row can be shown twice or missed.
  const a = paging({ page: 3, total: 500 });
  const b = paging({ page: 4, total: 500 });
  eq('consecutive pages do not overlap', b.from > a.to, true);
  eq('and leave no gap', b.from, a.to + 1);
}

console.log('\n--- pageCount ---');
eq('an exact multiple does not add an empty page', paging({ page: 1, total: 100 }).pageCount, 2);
eq('a remainder rounds up', paging({ page: 1, total: 101 }).pageCount, 3);
eq('one row is one page', paging({ page: 1, total: 1 }).pageCount, 1);
eq('no rows is still one page, not zero', paging({ page: 1, total: 0 }).pageCount, 1);
eq('a partial first page', paging({ page: 1, total: 7 }).pageCount, 1);

console.log('\n--- clamping hostile input ---');
eq('page 0 clamps to 1', paging({ page: 0, total: 100 }).page, 1);
eq('a negative page clamps to 1', paging({ page: -5, total: 100 }).page, 1);
eq('a non-numeric page falls back to 1', paging({ page: 'abc', total: 100 }).page, 1);
eq('an empty page falls back to 1', paging({ page: '', total: 100 }).page, 1);
eq('a fractional page is not rejected outright', paging({ page: 2.7, total: 500 }).page, 2.7);
eq('a huge pageSize is capped at 200', paging({ page: 1, pageSize: 100000, total: 10 }).size, 200);
eq('a zero pageSize falls back to the default', paging({ page: 1, pageSize: 0, total: 10 }).size, 50);
eq('a negative pageSize clamps to 1', paging({ page: 1, pageSize: -10, total: 10 }).size, 1);
eq(
  'a page past the end still produces a valid range, just an empty one',
  paging({ page: 999, total: 10 }).from,
  49900,
);

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
