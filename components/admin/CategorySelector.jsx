'use client';

import { useState, useMemo } from 'react';
import { Tag, Plus, Check } from 'lucide-react';

const DEFAULT_CATEGORIES = [
  'Tees',
  'Hoodies',
  'Jackets',
  'Oversized',
  'Pants',
  'Accessories',
];

export default function CategorySelector({
  defaultValue = 'Tees',
  name = 'category',
  existingCategories = [],
}) {
  const allCategories = useMemo(() => {
    const set = new Set([...DEFAULT_CATEGORIES, ...existingCategories]);
    if (defaultValue && !set.has(defaultValue)) {
      set.add(defaultValue);
    }
    return Array.from(set);
  }, [existingCategories, defaultValue]);

  const [selected, setSelected] = useState(() => {
    if (allCategories.includes(defaultValue)) return defaultValue;
    return defaultValue ? '__CUSTOM__' : 'Tees';
  });

  const [customValue, setCustomValue] = useState(() => {
    return allCategories.includes(defaultValue) ? '' : defaultValue;
  });

  const finalValue = selected === '__CUSTOM__' ? customValue.trim() : selected;

  return (
    <div className="space-y-2">
      <label
        htmlFor={`${name}-selector`}
        className="block text-label font-semibold uppercase tracking-[0.2em] text-zinc-400"
      >
        Category
      </label>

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
          {allCategories.map((cat) => (
            <option key={cat} value={cat} className="bg-zinc-900 text-white">
              {cat}
            </option>
          ))}
          <option value="__CUSTOM__" className="bg-zinc-900 text-red-400 font-semibold">
            + Add New / Custom Category...
          </option>
        </select>

        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-zinc-500">
          <Tag className="h-4 w-4" />
        </div>
      </div>

      {/* Custom Category Input if "__CUSTOM__" is selected */}
      {selected === '__CUSTOM__' && (
        <div className="pt-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="relative">
            <input
              type="text"
              autoFocus
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
              placeholder="Type new category (e.g. Jackets, Tracksuits, Vests)..."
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
    </div>
  );
}
