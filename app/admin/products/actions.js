'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit, AdminAuthError } from '@/lib/admin';
import { rateLimitAction } from '@/lib/rate-limit';
import { createServiceClient } from '@/lib/supabase/server';
import { slugify, firstFreeSlug } from '@/lib/slug';
import {
  parseProductFields,
  parseVariantRows,
  parseStockQty,
  skuFor,
  DEFAULT_SIZES,
  ValidationError,
} from '@/lib/product-input';

/**
 * Product actions.
 *
 * Every export here is a public HTTP endpoint with a generated name, not a
 * private function -- so each one calls requireAdmin() itself. Do not factor
 * that check into a shared helper that "the caller already did".
 *
 * Parsing and validation live in lib/product-input.js so create and edit share
 * one set of rules; a rule enforced on create but not on edit lasts until the
 * first time someone edits a product.
 *
 * Error strings returned to the client are deliberately generic. A raw Postgres
 * message names columns, constraints and sometimes values -- useful in the
 * server log, not something to hand a browser.
 */

/** Turn any thrown error into the flat shape useActionState renders. */
function toResult(err, tag) {
  if (err instanceof ValidationError) return { error: err.message };
  if (err instanceof AdminAuthError) return { error: err.message };
  console.error(`[${tag}]`, err?.message ?? err);
  return { error: 'Something went wrong. Please try again.' };
}

/** Storefront surfaces that show catalog data. */
function revalidateStorefront() {
  revalidatePath('/');
  revalidatePath('/shop');
  revalidatePath('/collections');
  revalidatePath('/admin/products');
}

/**
 * A slug that is free at the moment of insert.
 *
 * The database has the final say -- products.slug is UNIQUE, and two admins
 * creating "Oversized Tee" at once can both read the same free slug here. The
 * caller retries on 23505 rather than trusting this to be race-proof.
 */
async function nextFreeSlug(supabase, name) {
  const base = slugify(name);
  const { data, error } = await supabase
    .from('products')
    .select('slug')
    .like('slug', `${base}%`);

  if (error) throw new Error(`slug lookup: ${error.message}`);
  return firstFreeSlug(base, (data ?? []).map((r) => r.slug));
}

// ─── create ───────────────────────────────────────────────────────────────────

export async function createProduct(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'createProduct.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'product.create', limit: 30, windowMs: 60_000 });
  if (limited) return limited;

  let fields;
  try {
    fields = parseProductFields(formData);
  } catch (err) {
    return toResult(err, 'createProduct.validate');
  }

  // Initial stock, one field per default size. Validate before inserting
  // anything so a bad quantity cannot leave a product row with no variants.
  let initialStock;
  try {
    initialStock = DEFAULT_SIZES.map((size) => ({
      size,
      stock_qty: parseStockQty(formData.get(`stock_${size}`), `Stock for size ${size}`),
    }));
  } catch (err) {
    return toResult(err, 'createProduct.stock');
  }

  const supabase = createServiceClient();

  let product;
  // Retry once on a slug collision: between reading the free slug and inserting
  // it, another admin may have taken it.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let slug;
    try {
      slug = await nextFreeSlug(supabase, fields.name);
    } catch (err) {
      return toResult(err, 'createProduct.slug');
    }

    const { data, error } = await supabase
      .from('products')
      .insert({ ...fields, slug })
      .select('id, slug')
      .single();

    if (!error) {
      product = data;
      break;
    }
    if (error.code !== '23505') {
      return toResult(new Error(error.message), 'createProduct.insert');
    }
    // 23505 on the last attempt falls through to the guard below.
  }

  if (!product) {
    return { error: 'That product name is already taken. Try a slightly different name.' };
  }

  const variants = initialStock.map(({ size, stock_qty }) => ({
    product_id: product.id,
    size,
    sku: skuFor(product.slug, size),
    stock_qty,
  }));

  const { error: variantError } = await supabase.from('variants').insert(variants);

  if (variantError) {
    // A product with no variants renders on the storefront and cannot be added
    // to a cart. Rather than leave that, undo the insert and report honestly.
    // Safe to hard-delete: the row is seconds old and cannot be referenced by
    // an order yet.
    console.error('[createProduct.variants]', variantError.message);
    await supabase.from('products').delete().eq('id', product.id);
    return { error: 'Could not create the product’s sizes, so nothing was saved. Please try again.' };
  }

  await audit(admin, 'product.create', {
    targetType: 'product',
    targetId: product.id,
    detail: {
      name: fields.name,
      slug: product.slug,
      price_paise: fields.price_paise,
      active: fields.active,
      sizes: variants.map((v) => v.size),
    },
  });

  revalidateStorefront();
  return { ok: true, productId: product.id };
}

// ─── update ───────────────────────────────────────────────────────────────────

export async function updateProduct(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'updateProduct.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'product.update', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { error: 'Missing product id.' };

  let fields;
  let variantRows;
  try {
    fields = parseProductFields(formData);
    variantRows = parseVariantRows(formData);
  } catch (err) {
    return toResult(err, 'updateProduct.validate');
  }

  const supabase = createServiceClient();

  const { data: before, error: beforeError } = await supabase
    .from('products')
    .select('id, slug, name, price_paise, active, variants ( id, size )')
    .eq('id', id)
    .maybeSingle();

  if (beforeError) return toResult(new Error(beforeError.message), 'updateProduct.read');
  if (!before) return { error: 'That product no longer exists.' };

  // Every variant row the form claims to be editing must actually belong to
  // this product. Field names are attacker-controllable: without this check a
  // crafted POST could rename or restock another product's variant.
  const ownedIds = new Set((before.variants ?? []).map((v) => v.id));
  for (const row of variantRows) {
    if (row.id && !ownedIds.has(row.id)) {
      return { error: 'That product changed while you were editing. Reload and try again.' };
    }
  }

  const { error: updateError } = await supabase.from('products').update(fields).eq('id', id);
  if (updateError) return toResult(new Error(updateError.message), 'updateProduct.write');

  // ── variants ──
  // Deletions first: a size being renamed away frees its (product_id, size)
  // slot for a row later in the same submission.
  const toDelete = variantRows.filter((r) => r.deleted).map((r) => r.id);
  const toUpdate = variantRows.filter((r) => !r.deleted && r.id);
  const toInsert = variantRows.filter((r) => !r.deleted && !r.id);

  if (toDelete.length > 0) {
    // Refuse to delete a size that a real order references. order_items.
    // variant_id is ON DELETE SET NULL, so the delete would succeed and
    // silently break restock-on-cancel for that order.
    const { data: referenced, error: refError } = await supabase
      .from('order_items')
      .select('variant_id')
      .in('variant_id', toDelete);

    if (refError) return toResult(new Error(refError.message), 'updateProduct.variantRefs');

    const blocked = new Set((referenced ?? []).map((r) => r.variant_id));
    const deletable = toDelete.filter((vid) => !blocked.has(vid));

    if (blocked.size > 0) {
      const names = (before.variants ?? [])
        .filter((v) => blocked.has(v.id))
        .map((v) => v.size)
        .join(', ');
      return {
        error:
          `Size ${names} has been ordered before, so it cannot be removed. ` +
          'Set its stock to 0 instead — the storefront will show it as sold out.',
      };
    }

    if (deletable.length > 0) {
      const { error } = await supabase
        .from('variants')
        .delete()
        .in('id', deletable)
        .eq('product_id', id);
      if (error) return toResult(new Error(error.message), 'updateProduct.variantDelete');
    }
  }

  // Renames go through a temporary name first.
  //
  // variants has UNIQUE (product_id, size), and these updates are separate
  // statements rather than one transaction. Renaming S->M while another row
  // still holds M violates the constraint even when the end state is perfectly
  // valid -- swapping two sizes is the clearest case, and it would fail with
  // "Size M already exists" on a submission that is not in fact a duplicate.
  //
  // Parking every renamed row on a name nothing can collide with clears the
  // whole set of target names before any of them is claimed.
  const renames = toUpdate.filter((row) => {
    const current = (before.variants ?? []).find((v) => v.id === row.id);
    return current && current.size !== row.size;
  });

  for (const row of renames) {
    // The uuid makes this unique per row and unreachable by parseSize, so a
    // temporary name can never survive as a real one.
    const { error } = await supabase
      .from('variants')
      .update({ size: `__pending_${row.id}` })
      .eq('id', row.id)
      .eq('product_id', id);
    if (error) return toResult(new Error(error.message), 'updateProduct.variantRenamePark');
  }

  for (const row of toUpdate) {
    // sku carries the size, so a rename that left it alone would strand
    // `tee-m` on a variant now labelled XL. sku is UNIQUE across the table,
    // hence the same parking problem -- resolved by the pass above.
    const { error } = await supabase
      .from('variants')
      .update({
        size: row.size,
        sku: skuFor(before.slug, row.size),
        stock_qty: row.stock_qty,
      })
      .eq('id', row.id)
      .eq('product_id', id);
    if (error) {
      if (error.code === '23505') return { error: `Size "${row.size}" already exists on this product.` };
      return toResult(new Error(error.message), 'updateProduct.variantUpdate');
    }
  }

  if (toInsert.length > 0) {
    const { error } = await supabase.from('variants').insert(
      toInsert.map((row) => ({
        product_id: id,
        size: row.size,
        sku: skuFor(before.slug, row.size),
        stock_qty: row.stock_qty,
      })),
    );
    if (error) {
      if (error.code === '23505') return { error: 'One of the new sizes already exists on this product.' };
      return toResult(new Error(error.message), 'updateProduct.variantInsert');
    }
  }

  await audit(admin, 'product.update', {
    targetType: 'product',
    targetId: id,
    detail: {
      before: { name: before.name, price_paise: before.price_paise, active: before.active },
      after: { name: fields.name, price_paise: fields.price_paise, active: fields.active },
      // Names, not counts: "1 removed" leaves a later investigator replaying
      // the whole product history to learn which size went.
      variants: {
        added: toInsert.map((r) => r.size),
        renamed: renames.map((r) => ({
          from: (before.variants ?? []).find((v) => v.id === r.id)?.size ?? null,
          to: r.size,
        })),
        removed: (before.variants ?? []).filter((v) => toDelete.includes(v.id)).map((v) => v.size),
      },
    },
  });

  revalidateStorefront();
  revalidatePath(`/admin/products/${id}`);
  if (before.slug) revalidatePath(`/product/${before.slug}`);

  return { ok: true };
}

// ─── visibility ───────────────────────────────────────────────────────────────

export async function toggleProductActive(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'toggleProductActive.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'product.toggle', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { error: 'Missing product id.' };
  const next = formData.get('active') === 'true';

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('products')
    .update({ active: next })
    .eq('id', id)
    .select('slug')
    .maybeSingle();

  if (error) return toResult(new Error(error.message), 'toggleProductActive');
  if (!data) return { error: 'That product no longer exists.' };

  await audit(admin, next ? 'product.activate' : 'product.deactivate', {
    targetType: 'product',
    targetId: id,
  });

  revalidateStorefront();
  if (data.slug) revalidatePath(`/product/${data.slug}`);
  return { ok: true };
}

// ─── archive / delete ─────────────────────────────────────────────────────────

/**
 * Archive: hide from the storefront, keep the row.
 *
 * This is the safe default and what the delete button should reach for. The
 * row stays available for reporting, the variants stay linked to their order
 * items, and restock-on-cancel keeps working for orders still in flight.
 */
export async function archiveProduct(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'archiveProduct.auth');
  }

  const limited = rateLimitAction(admin.id, { name: 'product.archive', limit: 30, windowMs: 60_000 });
  if (limited) return limited;

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { error: 'Missing product id.' };

  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('products')
    .update({ active: false })
    .eq('id', id)
    .select('slug, name')
    .maybeSingle();

  if (error) return toResult(new Error(error.message), 'archiveProduct');
  if (!data) return { error: 'That product no longer exists.' };

  await audit(admin, 'product.archive', {
    targetType: 'product',
    targetId: id,
    detail: { name: data.name },
  });

  revalidateStorefront();
  if (data.slug) revalidatePath(`/product/${data.slug}`);
  return { ok: true, archived: true };
}

/**
 * Permanent delete, allowed only for a product no order has ever referenced.
 *
 * order_items.product_id is ON DELETE SET NULL, so deleting a sold product
 * would succeed and quietly cost two things: the line item loses its link for
 * reporting, and restock-on-cancel can no longer return that stock (see the
 * `variant_id is not null` guard in restock_order, migration 0008). Neither
 * failure is visible at the moment of deletion, which is exactly why this is
 * blocked rather than warned about.
 */
export async function deleteProduct(_prev, formData) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    return toResult(err, 'deleteProduct.auth');
  }

  // Permanent and irreversible, so the tightest of the product limits.
  const limited = rateLimitAction(admin.id, { name: 'product.delete', limit: 20, windowMs: 60_000 });
  if (limited) return limited;

  const id = String(formData.get('id') ?? '').trim();
  if (!id) return { error: 'Missing product id.' };

  const supabase = createServiceClient();

  const { data: product, error: readError } = await supabase
    .from('products')
    .select('id, name, slug')
    .eq('id', id)
    .maybeSingle();

  if (readError) return toResult(new Error(readError.message), 'deleteProduct.read');
  if (!product) return { error: 'That product no longer exists.' };

  const { count, error: countError } = await supabase
    .from('order_items')
    .select('id', { count: 'exact', head: true })
    .eq('product_id', id);

  if (countError) return toResult(new Error(countError.message), 'deleteProduct.count');

  if ((count ?? 0) > 0) {
    return {
      error:
        `“${product.name}” appears in ${count} order${count === 1 ? '' : 's'}, so deleting it would ` +
        'break those records. Archive it instead — it disappears from the storefront but stays in your history.',
      suggestArchive: true,
    };
  }

  // variants cascade on product delete (migration 0001), so one statement is
  // enough; deleting them separately first would only widen the window in
  // which a half-deleted product exists.
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) return toResult(new Error(error.message), 'deleteProduct');

  await audit(admin, 'product.delete', {
    targetType: 'product',
    targetId: id,
    detail: { name: product.name, slug: product.slug },
  });

  revalidateStorefront();
  return { ok: true, deleted: true };
}
