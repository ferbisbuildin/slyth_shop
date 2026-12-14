import 'server-only';

import { cache } from 'react';
import { createServiceClient } from './supabase/server';
import { getSetting, setSetting } from './settings';
import { revalidateTag, revalidatePath, unstable_cache } from 'next/cache';

export const DEFAULT_CATEGORIES = [
  'Tees',
  'Hoodies',
  'Jackets',
  'Oversized',
  'Pants',
  'Accessories',
];

/**
 * Fetch category configuration (custom added categories & deleted categories)
 * from the persistent admin audit store directly from the database.
 */
export async function fetchCategoriesConfig() {
  const v = await getSetting('categories');
  return {
    customCategories: Array.isArray(v?.customCategories) ? v.customCategories : [],
    deletedCategories: Array.isArray(v?.deletedCategories) ? v.deletedCategories : [],
  };
}

/**
 * Deduplicated per-request category configuration accessor.
 */
export const getCategoriesConfig = cache(fetchCategoriesConfig);

/**
 * Get all active categories combined with real-time product counts from the database.
 * Determines whether each category can be safely deleted (count === 0).
 */
export async function getCategoriesWithCounts() {
  try {
    const supabase = createServiceClient();

    // 1. Fetch current product categories and count frequencies
    const { data: products, error: prodErr } = await supabase
      .from('products')
      .select('category');

    if (prodErr) {
      console.error('[categories] Failed to query product categories:', prodErr.message);
    }

    const productCounts = {};
    for (const p of products || []) {
      const cat = String(p.category || '').trim();
      if (cat) {
        productCounts[cat] = (productCounts[cat] || 0) + 1;
      }
    }

    // 2. Fetch config for custom and deleted categories
    const config = await fetchCategoriesConfig();
    const deletedLowerSet = new Set(
      (config.deletedCategories || []).map((c) => String(c).toLowerCase().trim())
    );
    const customList = Array.isArray(config.customCategories) ? config.customCategories : [];

    // 3. Assemble complete list
    const categoryMap = new Map();

    // Defaults (unless deleted)
    for (const cat of DEFAULT_CATEGORIES) {
      if (!deletedLowerSet.has(cat.toLowerCase().trim())) {
        categoryMap.set(cat, productCounts[cat] || 0);
      }
    }

    // Custom categories added by admin (unless deleted)
    for (const cat of customList) {
      const trimmed = String(cat || '').trim();
      if (trimmed && !deletedLowerSet.has(trimmed.toLowerCase())) {
        categoryMap.set(trimmed, productCounts[trimmed] || 0);
      }
    }

    // Any category currently assigned to existing products MUST appear regardless
    for (const [cat, count] of Object.entries(productCounts)) {
      if (cat) {
        categoryMap.set(cat, count);
      }
    }

    return Array.from(categoryMap.entries()).map(([name, count]) => ({
      name,
      count,
      canDelete: count === 0,
    }));
  } catch (err) {
    console.error('[categories] getCategoriesWithCounts error:', err);
    return DEFAULT_CATEGORIES.map((cat) => ({
      name: cat,
      count: 0,
      canDelete: true,
    }));
  }
}

async function fetchActiveCategoryNames() {
  const withCounts = await getCategoriesWithCounts();
  return withCounts.map((c) => c.name);
}

/**
 * Deduplicated per-request category list for storefront navigation, filters, and dropdowns.
 * Always fresh on each page load.
 */
// Cross-request cache: this scans every product, and runs in the storefront
// layout on every page. saveCategoriesConfig and product saves revalidate it.
export const getActiveCategories = unstable_cache(fetchActiveCategoryNames, ['active_categories'], {
  tags: ['categories_config', 'products'],
  revalidate: 300,
});

/**
 * Save updated category configuration and aggressively revalidate storefront paths.
 */
export async function saveCategoriesConfig(admin, { customCategories, deletedCategories }) {
  await setSetting(admin, 'categories', {
    customCategories: Array.from(new Set(customCategories)),
    deletedCategories: Array.from(new Set(deletedCategories)),
  });

  try {
    revalidateTag('categories_config');
    revalidateTag('products');
    revalidatePath('/', 'layout');
    revalidatePath('/', 'page');
    revalidatePath('/shop', 'page');
    revalidatePath('/collections', 'page');
    revalidatePath('/admin/products', 'page');
    revalidatePath('/admin/products/new', 'page');
  } catch (e) {
    // Non-fatal if called in an environment without active request context
  }
}
