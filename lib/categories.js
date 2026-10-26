import 'server-only';

import { createServiceClient } from './supabase/server';
import { unstable_cache, revalidateTag, revalidatePath } from 'next/cache';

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
 * from the persistent admin audit store.
 */
async function fetchCategoriesConfig() {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('admin_audit_log')
      .select('detail')
      .eq('action', 'catalog.categories_config')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data?.detail) {
      return {
        customCategories: Array.isArray(data.detail.customCategories)
          ? data.detail.customCategories
          : [],
        deletedCategories: Array.isArray(data.detail.deletedCategories)
          ? data.detail.deletedCategories
          : [],
      };
    }
  } catch (err) {
    console.warn('[categories] Error fetching categories config:', err?.message ?? err);
  }

  return { customCategories: [], deletedCategories: [] };
}

export const getCategoriesConfig = unstable_cache(
  fetchCategoriesConfig,
  ['catalog_categories_config'],
  { tags: ['categories_config'], revalidate: 60 }
);

/**
 * Get all active categories combined with real-time product counts from the database.
 * Determines whether each category can be safely deleted (count === 0).
 */
export async function getCategoriesWithCounts() {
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
  const config = await getCategoriesConfig();
  const deletedSet = new Set(config.deletedCategories || []);
  const customSet = new Set(config.customCategories || []);

  // 3. Assemble complete list
  const categoryMap = new Map();

  // Defaults (unless deleted)
  for (const cat of DEFAULT_CATEGORIES) {
    if (!deletedSet.has(cat)) {
      categoryMap.set(cat, productCounts[cat] || 0);
    }
  }

  // Custom categories added by admin (unless deleted)
  for (const cat of customSet) {
    if (!deletedSet.has(cat)) {
      categoryMap.set(cat, productCounts[cat] || 0);
    }
  }

  // Any category currently assigned to existing products MUST appear regardless
  for (const [cat, count] of Object.entries(productCounts)) {
    categoryMap.set(cat, count);
  }

  return Array.from(categoryMap.entries()).map(([name, count]) => ({
    name,
    count,
    canDelete: count === 0,
  }));
}

/**
 * Save updated category configuration.
 */
export async function saveCategoriesConfig(admin, { customCategories, deletedCategories }) {
  const supabase = createServiceClient();

  const { error } = await supabase.from('admin_audit_log').insert({
    actor_id: admin.id,
    actor_email: admin.email,
    action: 'catalog.categories_config',
    target_type: 'categories_config',
    target_id: 'active_categories',
    detail: {
      customCategories: Array.from(new Set(customCategories)),
      deletedCategories: Array.from(new Set(deletedCategories)),
      updated_at: new Date().toISOString(),
    },
  });

  if (error) {
    throw new Error(`Failed to save categories configuration: ${error.message}`);
  }

  revalidateTag('categories_config');
  revalidateTag('products');
  revalidatePath('/admin/products');
  revalidatePath('/admin/products/new');
  revalidatePath('/shop');
}
