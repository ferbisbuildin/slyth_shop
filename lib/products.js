import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';

/**
 * Catalog reads, for Server Components.
 *
 * Deliberately uses the anon key rather than the service role: the catalog is
 * public, RLS already hides inactive products, and a read path that cannot
 * escalate is a read path that cannot leak. Reserve the service role for
 * writes and for data RLS forbids.
 */
let cachedCatalogClient = null;

function catalogClient() {
  if (cachedCatalogClient) return cachedCatalogClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Publishable key is the new name for the anon key; fall back so either works.
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase is not configured (NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY).');
  }
  cachedCatalogClient = createClient(url, key, { auth: { persistSession: false } });
  return cachedCatalogClient;
}

const PRODUCT_FIELDS = `
  id, slug, name, description,
  price_paise, compare_at_paise,
  category, collection, color, badge, image_url,
  rating_tenths, best_seller, trending,
  variants ( id, size, sku, stock_qty )
`;

/**
 * Total stock across a product's variants. Drives the "In stock" / "Low stock"
 * label the old hardcoded data carried as a string.
 */
function stockLabel(variants) {
  const total = variants.reduce((n, v) => n + v.stock_qty, 0);
  if (total === 0) return 'Sold out';
  if (total <= 5) return 'Low stock';
  return 'In stock';
}

/**
 * Parse single or multiple image URLs from the product record.
 * Supports legacy single URL strings, JSON-encoded URL arrays,
 * and newline/comma-delimited URLs.
 */
export function parseProductImages(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((s) => String(s).trim()).filter(Boolean);
        }
      } catch {
        // Fall back to string parsing below
      }
    }
    if (trimmed.includes('\n')) {
      return trimmed.split('\n').map((s) => s.trim()).filter(Boolean);
    }
    if (trimmed.includes(',') && !trimmed.startsWith('data:')) {
      return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    }
    return [trimmed];
  }
  return [];
}

/**
 * Map a database row to the shape the existing components already consume.
 *
 * Prices stay in paise. Components must render them through `formatPaise`
 * (or the `<Price>` primitive), never by dividing here -- the moment a rupee
 * float exists, the invariant in lib/money.js is gone.
 */
function toProduct(row) {
  const variants = row.variants ?? [];
  const images = parseProductImages(row.image_url);
  const primaryImage = images[0] || row.image_url || '';

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    pricePaise: row.price_paise,
    compareAtPaise: row.compare_at_paise,
    category: row.category,
    collection: row.collection,
    color: row.color,
    badge: row.badge,
    image: primaryImage,
    images: images.length > 0 ? images : [primaryImage],
    rating: row.rating_tenths / 10,
    bestSeller: row.best_seller,
    trending: row.trending,
    sizes: variants.map((v) => v.size),
    variants: variants.map((v) => ({
      id: v.id,
      size: v.size,
      sku: v.sku,
      stockQty: v.stock_qty,
    })),
    stock: stockLabel(variants),
  };
}

async function fetchAllProducts() {
  const { data, error } = await catalogClient()
    .from('products')
    .select(PRODUCT_FIELDS)
    .order('created_at', { ascending: true });

  if (error) throw new Error(`getAllProducts: ${error.message}`);
  return data.map(toProduct);
}

export const getAllProducts = unstable_cache(
  fetchAllProducts,
  ['catalog_all_products'],
  { tags: ['products'], revalidate: 60 }
);

async function fetchProductBySlug(slug) {
  const { data, error } = await catalogClient()
    .from('products')
    .select(PRODUCT_FIELDS)
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw new Error(`getProductBySlug(${slug}): ${error.message}`);
  return data ? toProduct(data) : null;
}

/** Returns null when the slug is unknown or the product is inactive. */
export async function getProductBySlug(slug) {
  return unstable_cache(
    () => fetchProductBySlug(slug),
    [`product_slug_${slug}`],
    { tags: ['products', `product_${slug}`], revalidate: 60 }
  )();
}

/** Slugs for `generateStaticParams`, so product pages prerender. Only live products. */
export async function getAllProductSlugs() {
  const { data, error } = await catalogClient().from('products').select('slug').eq('active', true);
  if (error) throw new Error(`getAllProductSlugs: ${error.message}`);
  return data.map((r) => r.slug);
}
