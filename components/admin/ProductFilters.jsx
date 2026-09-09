'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Search } from 'lucide-react';

/**
 * Search and status filters for the product list.
 *
 * State lives in the URL, not in this component: the server page reads
 * searchParams and does the filtering, so a filtered view is linkable, survives
 * a reload, and needs no client-side copy of the catalog.
 *
 * The search box is debounced and navigates with `replace` rather than `push`,
 * so typing eight characters does not leave eight entries in the back stack.
 */
export default function ProductFilters({ filters, activeStatus, query }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(query ?? '');

  // Keep the box in step when the URL changes underneath it -- a back button,
  // or the "Clear filters" link in the empty state.
  useEffect(() => {
    setValue(query ?? '');
  }, [query]);

  const buildHref = (patch) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, v] of Object.entries(patch)) {
      if (v) next.set(key, v);
      else next.delete(key);
    }
    // Any change of filter goes back to page 1. Keeping the page number would
    // land the admin on page 7 of a result set that may now be two rows long,
    // which renders as an empty table and reads as a bug.
    next.delete('page');
    const qs = next.toString();
    return qs ? `/admin/products?${qs}` : '/admin/products';
  };

  useEffect(() => {
    const current = searchParams.get('q') ?? '';
    if (value === current) return undefined;

    const id = setTimeout(() => {
      startTransition(() => router.replace(buildHref({ q: value }), { scroll: false }));
    }, 300);

    return () => clearTimeout(id);
    // buildHref is derived from searchParams, which is already a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, searchParams, router]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative min-w-0 flex-1 sm:max-w-xs">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
          aria-hidden="true"
        />
        <input
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search by name or category"
          aria-label="Search products"
          className="focus-ring w-full rounded-full border border-white/10 bg-black/45 py-2.5 pl-10 pr-4 text-xs text-white placeholder:text-zinc-500 transition duration-300 motion-reduce:transition-none"
        />
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {filters.map((f) => {
          const isActive = (f.value ?? '') === (activeStatus ?? '');
          return (
            <button
              key={f.label}
              type="button"
              aria-pressed={isActive}
              onClick={() =>
                startTransition(() =>
                  router.replace(buildHref({ status: f.value }), { scroll: false }),
                )
              }
              className={[
                'focus-ring rounded-full border px-4 py-2 text-micro font-semibold uppercase tracking-wider',
                'transition duration-300 motion-reduce:transition-none',
                isActive
                  ? 'border-red-500/40 bg-red-500/10 text-red-400'
                  : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white',
              ].join(' ')}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* aria-live so a screen reader hears that the list is updating. */}
      <span aria-live="polite" className="text-micro text-zinc-500">
        {pending ? 'Filtering…' : ''}
      </span>
    </div>
  );
}
