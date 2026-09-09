/**
 * Variant write sequencing.
 *
 * updateProduct writes variants as four passes -- delete, park renames on a
 * temporary name, apply renames and stock, insert -- against a table with
 * UNIQUE (product_id, size) and UNIQUE (sku), using separate statements rather
 * than one transaction.
 *
 * The failure this guards against: a submission whose END state is perfectly
 * valid but whose INTERMEDIATE state violates a unique constraint. Swapping two
 * size labels is the plain example, and it fails on any implementation that
 * renames rows in place.
 *
 * This models the sequence rather than calling the Server Action, because the
 * action needs a Supabase connection. The model is the ordering itself, which
 * is the part that was wrong.
 */
import { parseVariantRows, skuFor } from '../product-input.js';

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

function fd(obj) {
  const f = new FormData();
  for (const [k, v] of Object.entries(obj)) f.append(k, v);
  return f;
}

/**
 * An in-memory stand-in for the variants table, enforcing the two unique
 * constraints the real table has.
 */
class VariantTable {
  constructor(rows) {
    this.rows = rows.map((r) => ({ ...r }));
  }

  #assertUnique(candidate, ignoreId) {
    for (const r of this.rows) {
      if (r.id === ignoreId) continue;
      if (r.product_id === candidate.product_id && r.size === candidate.size) {
        const err = new Error(`duplicate key: (product_id, size)=(${candidate.size})`);
        err.code = '23505';
        throw err;
      }
      if (r.sku === candidate.sku) {
        const err = new Error(`duplicate key: sku=(${candidate.sku})`);
        err.code = '23505';
        throw err;
      }
    }
  }

  update(id, patch) {
    const row = this.rows.find((r) => r.id === id);
    if (!row) throw new Error(`no such variant ${id}`);
    const next = { ...row, ...patch };
    this.#assertUnique(next, id);
    Object.assign(row, next);
  }

  insert(row) {
    this.#assertUnique(row, null);
    this.rows.push({ ...row });
  }

  delete(id) {
    this.rows = this.rows.filter((r) => r.id !== id);
  }

  sizes() {
    return this.rows.map((r) => r.size).sort();
  }

  skus() {
    return this.rows.map((r) => r.sku).sort();
  }
}

/** The exact pass order in updateProduct. */
function applyVariantWrites(table, before, rows, { slug, productId }) {
  const toDelete = rows.filter((r) => r.deleted).map((r) => r.id);
  const toUpdate = rows.filter((r) => !r.deleted && r.id);
  const toInsert = rows.filter((r) => !r.deleted && !r.id);

  for (const id of toDelete) table.delete(id);

  const renames = toUpdate.filter((row) => {
    const current = before.find((v) => v.id === row.id);
    return current && current.size !== row.size;
  });

  for (const row of renames) {
    table.update(row.id, { size: `__pending_${row.id}`, sku: `__pending_sku_${row.id}` });
  }

  for (const row of toUpdate) {
    table.update(row.id, {
      size: row.size,
      sku: skuFor(slug, row.size),
      stock_qty: row.stock_qty,
    });
  }

  for (const row of toInsert) {
    table.insert({
      id: `new-${row.size}`,
      product_id: productId,
      size: row.size,
      sku: skuFor(slug, row.size),
      stock_qty: row.stock_qty,
    });
  }
}

const SLUG = 'tee';
const PID = 'p1';

function seed(sizes) {
  return new VariantTable(
    sizes.map((size, i) => ({
      id: `v${i}`,
      product_id: PID,
      size,
      sku: skuFor(SLUG, size),
      stock_qty: 10,
    })),
  );
}

const beforeOf = (table) => table.rows.map((r) => ({ id: r.id, size: r.size }));

console.log('--- the swap that broke the naive implementation ---');
{
  const table = seed(['S', 'M']);
  const before = beforeOf(table);
  // v0: S -> M, v1: M -> S. End state valid, intermediate state is not.
  const rows = parseVariantRows(
    fd({
      variant_id_0: 'v0',
      variant_size_0: 'M',
      variant_stock_0: '10',
      variant_id_1: 'v1',
      variant_size_1: 'S',
      variant_stock_1: '10',
    }),
  );

  let threw = null;
  try {
    applyVariantWrites(table, before, rows, { slug: SLUG, productId: PID });
  } catch (err) {
    threw = err;
  }

  eq('swapping two sizes does not violate the unique constraint', threw, null);
  eq('both sizes still exist after the swap', table.sizes(), ['M', 'S']);
  eq('skus follow the rename', table.skus(), ['tee-m', 'tee-s']);
  eq('no temporary name survives', table.rows.some((r) => r.size.startsWith('__pending')), false);
}

console.log('\n--- rename frees a name for a new size in the same save ---');
{
  const table = seed(['M']);
  const before = beforeOf(table);
  const rows = parseVariantRows(
    fd({
      variant_id_0: 'v0',
      variant_size_0: 'XL',
      variant_stock_0: '4',
      variant_id_1: '',
      variant_size_1: 'M',
      variant_stock_1: '7',
    }),
  );

  let threw = null;
  try {
    applyVariantWrites(table, before, rows, { slug: SLUG, productId: PID });
  } catch (err) {
    threw = err;
  }

  eq('renaming M to XL and adding a fresh M succeeds', threw, null);
  eq('both sizes present', table.sizes(), ['M', 'XL']);
  eq('the renamed row kept its stock', table.rows.find((r) => r.size === 'XL').stock_qty, 4);
  eq('the new row took its own stock', table.rows.find((r) => r.size === 'M').stock_qty, 7);
}

console.log('\n--- delete frees a name for a rename in the same save ---');
{
  const table = seed(['S', 'M']);
  const before = beforeOf(table);
  // Delete M, rename S -> M.
  const rows = parseVariantRows(
    fd({
      variant_id_0: 'v0',
      variant_size_0: 'M',
      variant_stock_0: '3',
      variant_id_1: 'v1',
      variant_size_1: '',
      variant_stock_1: '0',
    }),
  );

  let threw = null;
  try {
    applyVariantWrites(table, before, rows, { slug: SLUG, productId: PID });
  } catch (err) {
    threw = err;
  }

  eq('deleting M and renaming S to M succeeds', threw, null);
  eq('only the renamed row remains', table.sizes(), ['M']);
  eq('its sku was rewritten', table.skus(), ['tee-m']);
}

console.log('\n--- a genuine duplicate is still rejected ---');
{
  const table = seed(['S', 'M']);
  const before = beforeOf(table);
  let threw = null;
  try {
    // Two live rows both claiming M -- caught in parsing, before any write.
    parseVariantRows(
      fd({
        variant_id_0: 'v0',
        variant_size_0: 'M',
        variant_stock_0: '1',
        variant_id_1: 'v1',
        variant_size_1: 'M',
        variant_stock_1: '2',
      }),
    );
  } catch (err) {
    threw = err;
  }
  eq('a real duplicate is refused', threw?.name, 'ValidationError');
  eq('nothing was written', table.sizes(), ['M', 'S']);
}

console.log('\n--- stock-only edits do not touch the name ---');
{
  const table = seed(['S', 'M']);
  const before = beforeOf(table);
  const rows = parseVariantRows(
    fd({
      variant_id_0: 'v0',
      variant_size_0: 'S',
      variant_stock_0: '99',
      variant_id_1: 'v1',
      variant_size_1: 'M',
      variant_stock_1: '0',
    }),
  );

  applyVariantWrites(table, before, rows, { slug: SLUG, productId: PID });

  eq('sizes unchanged', table.sizes(), ['M', 'S']);
  eq('stock applied', table.rows.find((r) => r.size === 'S').stock_qty, 99);
  eq('zero stock is allowed, not treated as a delete', table.rows.find((r) => r.size === 'M').stock_qty, 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
