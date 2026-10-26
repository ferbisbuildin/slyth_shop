'use server';

import { revalidatePath, revalidateTag } from 'next/cache';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { rupeesToPaise, assertPaise } from '@/lib/money';
import { deleteCloudinaryImage } from '@/lib/cloudinary';

function extractImageUrls(raw) {
  if (!raw || typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) return arr.map((s) => String(s).trim()).filter(Boolean);
    } catch {}
  }
  if (trimmed.includes('\n')) return trimmed.split('\n').map((s) => s.trim()).filter(Boolean);
  if (trimmed.includes(',') && !trimmed.startsWith('data:')) return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  return [trimmed];
}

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
    .select('name, price_paise, active, image_url')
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

  // Clean up replaced or removed Cloudinary images to prevent orphaned storage bloat
  const beforeUrls = extractImageUrls(before?.image_url);
  const patchUrls = new Set(extractImageUrls(patch.image_url));
  const removedCloudinaryUrls = beforeUrls.filter(
    (u) => !patchUrls.has(u) && u.includes('res.cloudinary.com'),
  );

  for (const url of removedCloudinaryUrls) {
    try {
      await deleteCloudinaryImage(url);
    } catch (err) {
      console.warn('[updateProduct] Failed to cleanup replaced Cloudinary image:', err?.message ?? err);
    }
  }

  await audit(admin, 'product.update', {
    targetType: 'product',
    targetId: id,
    detail: {
      before: before ? { name: before.name, price_paise: before.price_paise, active: before.active } : null,
      after: { name: patch.name, price_paise: patch.price_paise, active: patch.active },
    },
  });

  // The storefront caches the catalog; a price change must be visible at once.
  revalidateTag('products');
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

  revalidateTag('products');
  revalidatePath('/shop');
  revalidatePath('/');
  revalidatePath('/admin/products');
  return { ok: true };
}

export async function createProduct(_prev, formData) {
  const admin = await requireAdmin();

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

  const name = String(formData.get('name') ?? '').trim();
  const description = String(formData.get('description') ?? '').trim();
  const category = String(formData.get('category') ?? '').trim();
  const collection = String(formData.get('collection') ?? '').trim();
  const badge = String(formData.get('badge') ?? '').trim() || null;
  const imageUrl = String(formData.get('imageUrl') ?? '').trim();
  const active = formData.get('active') === 'on';

  if (!name) return { error: 'Name is required.' };
  if (!category) return { error: 'Category is required.' };
  if (!collection) return { error: 'Collection is required.' };
  if (!imageUrl) return { error: 'Image URL is required.' };

  const baseSlug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
  const slug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

  const supabase = createServiceClient();

  const { data: product, error } = await supabase
    .from('products')
    .insert({
      name,
      slug,
      description,
      category,
      collection,
      badge,
      image_url: imageUrl,
      price_paise: pricePaise,
      compare_at_paise: compareAtPaise,
      active,
    })
    .select()
    .single();

  if (error || !product) {
    console.error('[createProduct]', error?.message);
    return { error: 'Could not create product: ' + (error?.message ?? '') };
  }

  // Size variants (default S, M, L, XL, XXL)
  const sizes = ['S', 'M', 'L', 'XL', 'XXL'];
  const variantsToInsert = [];

  for (const size of sizes) {
    const rawQty = formData.get(`stock_${size}`);
    const qty = rawQty !== null && rawQty !== undefined && rawQty !== '' ? Number(rawQty) : 10;
    if (Number.isInteger(qty) && qty >= 0) {
      variantsToInsert.push({
        product_id: product.id,
        size,
        sku: `${product.slug}-${size.toLowerCase()}`,
        stock_qty: qty,
      });
    }
  }

  if (variantsToInsert.length > 0) {
    const { error: vErr } = await supabase.from('variants').insert(variantsToInsert);
    if (vErr) {
      console.error('[createProduct variants]', vErr.message);
    }
  }

  await audit(admin, 'product.create', {
    targetType: 'product',
    targetId: product.id,
    detail: { name, price_paise: pricePaise, active },
  });

  revalidateTag('products');
  revalidatePath('/shop');
  revalidatePath('/');
  revalidatePath('/admin/products');

  return { ok: true, productId: product.id };
}

export async function deleteProduct(_prev, formData) {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  if (!id) return { error: 'Missing product id.' };

  const supabase = createServiceClient();

  // Retrieve existing images to clean up Cloudinary assets
  const { data: prod } = await supabase
    .from('products')
    .select('image_url')
    .eq('id', id)
    .maybeSingle();

  // Delete variants first
  await supabase.from('variants').delete().eq('product_id', id);

  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    console.error('[deleteProduct]', error.message);
    return { error: 'Could not delete product.' };
  }

  // Cleanup Cloudinary images to prevent orphaned storage in free tier
  if (prod?.image_url) {
    const urls = extractImageUrls(prod.image_url).filter((u) => u.includes('res.cloudinary.com'));
    for (const url of urls) {
      try {
        await deleteCloudinaryImage(url);
      } catch (err) {
        console.warn('[deleteProduct] Failed to delete Cloudinary image:', err?.message ?? err);
      }
    }
  }

  await audit(admin, 'product.delete', {
    targetType: 'product',
    targetId: id,
  });

  revalidateTag('products');
  revalidatePath('/shop');
  revalidatePath('/');
  revalidatePath('/admin/products');

  return { ok: true, deleted: true };
}
