'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Tag, Plus, Check, Trash2, Lock, Settings2, ChevronDown, ChevronUp, AlertCircle, Loader2 } from 'lucide-react';
import {
  getCategoriesWithCountsAction,
  deleteCategoryAction,
  addCategoryAction,
} from '@/app/admin/(dashboard)/products/category-actions';

const DEFAULT_FALLBACK_CATEGORIES = [
  'Tees',
  'Hoodies',
  'Jackets',
  'Oversized',
];

export default function CategorySelector({
  defaultValue = 'Tees',
  name = 'category',
  existingCategories = [],
}) {
  const router = useRouter();
  const [categoryItems, setCategoryItems] = useState(() => {
    const initialNames = Array.from(new Set([...DEFAULT_FALLBACK_CATEGORIES, ...existingCategories]));
    if (defaultValue && !initialNames.includes(defaultValue)) {
      initialNames.push(defaultValue);
    }
    return initialNames.map((cat) => ({
      name: cat,
      count: 0,
      canDelete: true,
    }));
  });

  const [loading, setLoading] = useState(false);
  const [showManager, setShowManager] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [deletingCat, setDeletingCat] = useState(null);
  const [statusMsg, setStatusMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  // Fetch live categories with real-time product counts
  const loadCategories = async () => {
    try {
      setLoading(true);
      const res = await getCategoriesWithCountsAction();
      if (res?.ok && Array.isArray(res.categories)) {
        setCategoryItems(res.categories);
      }
    } catch (err) {
      console.warn('[CategorySelector] Could not load category counts:', err?.message ?? err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const categoryNames = useMemo(() => {
    const names = categoryItems.map((c) => c.name);
    if (defaultValue && !names.includes(defaultValue)) {
      names.push(defaultValue);
    }
    return names;
  }, [categoryItems, defaultValue]);

  const [selected, setSelected] = useState(() => {
    if (categoryNames.includes(defaultValue)) return defaultValue;
    return defaultValue ? '__CUSTOM__' : 'Tees';
  });

  const [customValue, setCustomValue] = useState(() => {
    return categoryNames.includes(defaultValue) ? '' : defaultValue;
  });

  // Ensure selected category stays valid if categories change
  useEffect(() => {
    if (selected !== '__CUSTOM__' && !categoryNames.includes(selected)) {
      setSelected(categoryNames[0] || 'Tees');
    }
  }, [categoryNames, selected]);

  const finalValue = selected === '__CUSTOM__' ? customValue.trim() : selected;

  const handleAddCategory = async (e) => {
    e?.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const res = await addCategoryAction(trimmed);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }

      setNewCatName('');
      setStatusMsg(`Category "${trimmed}" added.`);
      setSelected(trimmed);
      await loadCategories();
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to add category.');
    }
  };

  const handleDeleteCategory = async (catToDelete) => {
    const item = categoryItems.find((c) => c.name === catToDelete);
    if (item && item.count > 0) {
      setErrorMsg(`Cannot delete "${catToDelete}": ${item.count} products still use it.`);
      return;
    }

    if (!confirm(`Delete category "${catToDelete}"? This cannot be undone.`)) {
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setDeletingCat(catToDelete);

    try {
      const res = await deleteCategoryAction(catToDelete);
      if (res?.error) {
        setErrorMsg(res.error);
        return;
      }

      setStatusMsg(`Category "${catToDelete}" deleted successfully.`);
      // If the deleted category was currently selected, select another valid one
      if (selected === catToDelete) {
        const remaining = categoryNames.filter((c) => c !== catToDelete);
        setSelected(remaining[0] || 'Tees');
      }

      await loadCategories();
      router.refresh();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to delete category.');
    } finally {
      setDeletingCat(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label
          htmlFor={`${name}-selector`}
          className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400"
        >
          Category
        </label>

        <button
          type="button"
          onClick={() => {
            setShowManager((prev) => !prev);
            setErrorMsg(null);
            setStatusMsg(null);
          }}
          className="inline-flex items-center gap-1.5 text-micro font-medium uppercase tracking-wider text-zinc-400 hover:text-white transition px-2 py-0.5 rounded border border-white/5 hover:border-white/20 bg-white/3"
        >
          <Settings2 className="h-3 w-3 text-red-400" />
          {showManager ? 'Close Manager' : 'Manage Categories'}
          {showManager ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>
      </div>

      {/* Hidden input submitted with the form */}
      <input type="hidden" name={name} value={finalValue} required />

      {/* Select Dropdown */}
      <div className="relative">
        <select
          id={`${name}-selector`}
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="focus-ring w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs text-white sm:text-sm appearance-none cursor-pointer pr-10"
        >
          {categoryNames.map((cat) => {
            const count = categoryItems.find((c) => c.name === cat)?.count ?? 0;
            return (
              <option key={cat} value={cat} className="bg-zinc-900 text-white">
                {cat} {count > 0 ? `(${count} items)` : '(0 items)'}
              </option>
            );
          })}
          <option value="__CUSTOM__" className="bg-zinc-900 text-red-400 font-semibold">
            + Add New / Custom Category...
          </option>
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-zinc-500">
          <Tag className="h-4 w-4" />
        </div>
      </div>

      {/* Custom Category Quick Input if "__CUSTOM__" is selected */}
      {selected === '__CUSTOM__' && (
        <div className="pt-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="relative">
            <input
              type="text"
              autoFocus
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              placeholder="Type new category (e.g. Compression, Tracksuits, Vests)..."
              required
              className="focus-ring w-full rounded-xl border border-red-500/40 bg-red-950/20 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 sm:text-sm"
            />
            {customValue.trim() && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-400 flex items-center gap-1 text-[11px]">
                <Check className="h-3.5 w-3.5" />
                Will be added
              </span>
            )}
          </div>
          <p className="mt-1 text-micro text-zinc-400">
            This new category will automatically be saved and displayed on your storefront filters.
          </p>
        </div>
      )}

      {/* Category Management Drawer / Panel */}
      {showManager && (
        <div className="mt-3 rounded-2xl border border-white/10 bg-zinc-950/90 p-4 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200 shadow-xl">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                Category Manager
              </h4>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Categories with 0 products can be deleted as per your will. Categories with active products are protected.
              </p>
            </div>
            {loading && <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />}
          </div>

          {/* Feedback Messages */}
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {statusMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
              <Check className="h-4 w-4 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Quick Add Form */}
          <form onSubmit={handleAddCategory} className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Add category name..."
              className="focus-ring flex-1 rounded-xl border border-white/10 bg-black/60 px-3 py-2 text-xs text-white placeholder-zinc-500"
            />
            <button
              type="submit"
              disabled={!newCatName.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-40 disabled:hover:bg-red-600 transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          {/* Categories List with Product Counts & Controlled Deletion */}
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
            {categoryItems.map((cat) => {
              const isDeleting = deletingCat === cat.name;
              return (
                <div
                  key={cat.name}
                  className="flex items-center justify-between rounded-xl border border-white/5 bg-white/2 px-3 py-2 text-xs transition hover:bg-white/4"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-semibold text-white truncate">{cat.name}</span>
                    {cat.count > 0 ? (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium uppercase text-emerald-400">
                        {cat.count} product{cat.count === 1 ? '' : 's'} (In Use)
                      </span>
                    ) : (
                      <span className="rounded-full border border-zinc-700 bg-zinc-800/80 px-2 py-0.5 text-[10px] font-medium uppercase text-zinc-400">
                        0 products (Unused)
                      </span>
                    )}
                  </div>

                  <div>
                    {cat.canDelete ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.name)}
                        disabled={isDeleting}
                        title={`Delete unused category "${cat.name}"`}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-500/20 bg-red-500/10 px-2 py-1 text-[11px] font-medium text-red-400 hover:bg-red-500/20 hover:border-red-500/40 transition disabled:opacity-50"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="h-3.5 w-3.5" />
                        )}
                        <span>Delete</span>
                      </button>
                    ) : (
                      <span
                        title="Protected: Category cannot be deleted while assigned to products"
                        className="inline-flex items-center gap-1 text-[11px] text-zinc-600 px-2 py-1 cursor-not-allowed"
                      >
                        <Lock className="h-3 w-3" />
                        <span>Protected</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
