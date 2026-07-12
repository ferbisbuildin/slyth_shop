'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { rupeesToPaise, assertPaise } from '@/lib/money';

/**
 * Product actions.
 *
 * The admin types rupees; we store integer paise. rupeesToPaise rounds rather
 * than truncates, because 19.99 * 100 is 1998.9999999999998 in IEEE-754 and
 * truncation loses a paisa on a large fraction of realistic prices. The value
 * that reaches the database is always an integer -- assertPaise makes that a
 * thrown error rather than a silent float.
 */

function parseRupees(value, label) {
  const n = Number(String(value ?? '').trim());
  if (!Number.isFinite(n) || n < 0) throw new Error(`${label} must be a number.`);
  return assertPaise(rupeesToPaise(n), label);
}

export async function updateProduct(_prev, formData) {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  if (!id) return { error: 'Missing product id.' };

  let pricePaise;
  let compareAtPaise = null;
  try {
    pricePaise = parseRupees(formData.get('price'), 'Price');
    const cmp = String(formData.get('compareAt') ?? '').trim();
    if (cmp) compareAtPaise = parseRupees(cmp, 'Compare-at price');
  } catch (err) {
    return { error: err.message };
  }

  if (pricePaise < 100) return { error: 'Price must be at least ₹1 (PhonePe rejects less).' };
  if (compareAtPaise !== null && compareAtPaise <= pricePaise) {
    return { error: 'Compare-at price must be higher than the price, or left blank.' };
  }

  const supabase = createServiceClient();

  const { data: before } = await supabase
    .from('products')
    .select('name, price_paise, active')
    .eq('id', id)
    .maybeSingle();

  const patch = {
    name: String(formData.get('name') ?? '').trim(),
    description: String(formData.get('description') ?? '').trim(),
    price_paise: pricePaise,
    compare_at_paise: compareAtPaise,
    category: String(formData.get('category') ?? '').trim(),
    collection: String(formData.get('collection') ?? '').trim(),
    badge: String(formData.get('badge') ?? '').trim() || null,
    image_url: String(formData.get('imageUrl') ?? '').trim(),
    active: formData.get('active') === 'on',
  };

  if (!patch.name) return { error: 'Name is required.' };
  if (!patch.image_url) return { error: 'Image URL is required.' };

  const { error } = await supabase.from('products').update(patch).eq('id', id);
  if (error) {
    console.error('[updateProduct]', error.message);
    return { error: 'Could not save the product.' };
  }

  // Per-variant stock. Each variant arrives as stock_<variantId>. Validate
  // every quantity FIRST, so a bad value cannot leave some variants updated and
  // others not (there is no transaction across these).
  const stockChanges = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith('stock_')) continue;
    const variantId = key.slice('stock_'.length);
    const qty = Number(value);
    if (!Number.isInteger(qty) || qty < 0) {
      return { error: 'Stock must be a whole number, zero or more.' };
    }
    stockChanges.push({ variantId, qty });
  }

  // Scope each update to BOTH the variant id and the product being edited. Form
  // field names are attacker-controllable, so without the product_id filter a
  // crafted POST could rewrite the stock of a variant belonging to a different
  // product. The filter makes such an update match zero rows.
  await Promise.all(
    stockChanges.map(({ variantId, qty }) =>
      supabase.from('variants').update({ stock_qty: qty }).eq('id', variantId).eq('product_id', id),
    ),
  );

  await audit(admin, 'product.update', {
    targetType: 'product',
    targetId: id,
    detail: {
      before: before ? { name: before.name, price_paise: before.price_paise, active: before.active } : null,
      after: { name: patch.name, price_paise: patch.price_paise, active: patch.active },
    },
  });

  // The storefront caches the catalog; a price change must be visible at once.
  revalidatePath('/shop');
  revalidatePath('/');
  revalidatePath(`/admin/products/${id}`);
  revalidatePath('/admin/products');

  return { ok: true };
}

export async function toggleProductActive(_prev, formData) {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const next = formData.get('active') === 'true';

  const supabase = createServiceClient();
  const { error } = await supabase.from('products').update({ active: next }).eq('id', id);
  if (error) {
    console.error('[toggleProductActive]', error.message);
    return { error: 'Could not update the product.' };
  }

  await audit(admin, next ? 'product.activate' : 'product.deactivate', {
    targetType: 'product',
    targetId: id,
  });

  revalidatePath('/shop');
  revalidatePath('/admin/products');
  return { ok: true };
}
