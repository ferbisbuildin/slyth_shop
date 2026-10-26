'use server';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import {
  getCategoriesWithCounts,
  fetchCategoriesConfig,
  saveCategoriesConfig,
} from '@/lib/categories';

/**
 * Fetch all categories with real-time product counts.
 */
export async function getCategoriesWithCountsAction() {
  await requireAdmin();
  const categories = await getCategoriesWithCounts();
  return { ok: true, categories };
}

/**
 * Delete a category that has 0 products.
 * If any products still use this category, deletion is strictly refused.
 */
export async function deleteCategoryAction(categoryName) {
  const admin = await requireAdmin();

  const name = String(categoryName || '').trim();
  if (!name) {
    return { error: 'Category name is required.' };
  }

  const supabase = createServiceClient();

  // Ground-truth check in database: verify no products are assigned (case-insensitive)
  const { count, error: countErr } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .ilike('category', name);

  if (countErr) {
    console.error('[deleteCategoryAction] Database count check failed:', countErr.message);
    return { error: 'Could not verify category usage.' };
  }

  if (typeof count === 'number' && count > 0) {
    return {
      error: `Cannot delete category "${name}": ${count} product${count === 1 ? '' : 's'} currently use it.`,
    };
  }

  try {
    const config = await fetchCategoriesConfig();
    const customCategories = (config.customCategories || []).filter(
      (c) => String(c).toLowerCase().trim() !== name.toLowerCase()
    );
    const deletedCategories = Array.from(
      new Set([...(config.deletedCategories || []), name])
    );

    await saveCategoriesConfig(admin, { customCategories, deletedCategories });

    await audit(admin, 'catalog.category_delete', {
      targetType: 'category',
      targetId: name,
      detail: { deletedCategory: name, productCount: 0 },
    });

    return { ok: true, deleted: name };
  } catch (err) {
    console.error('[deleteCategoryAction]', err);
    return { error: err.message || 'Failed to delete category.' };
  }
}

/**
 * Add a new custom category.
 */
export async function addCategoryAction(categoryName) {
  const admin = await requireAdmin();

  const name = String(categoryName || '').trim();
  if (!name) {
    return { error: 'Category name cannot be empty.' };
  }

  if (name.length < 2 || name.length > 50) {
    return { error: 'Category name must be between 2 and 50 characters.' };
  }

  try {
    const config = await fetchCategoriesConfig();
    const customCategories = Array.from(
      new Set([...(config.customCategories || []), name])
    );
    // If it was previously in deletedCategories, restore it
    const deletedCategories = (config.deletedCategories || []).filter(
      (c) => String(c).toLowerCase().trim() !== name.toLowerCase()
    );

    await saveCategoriesConfig(admin, { customCategories, deletedCategories });

    await audit(admin, 'catalog.category_create', {
      targetType: 'category',
      targetId: name,
      detail: { createdCategory: name },
    });

    return { ok: true, category: name };
  } catch (err) {
    console.error('[addCategoryAction]', err);
    return { error: err.message || 'Failed to add category.' };
  }
}
