'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';

import Price from './ui/Price';
import { useUI } from './providers';
import { getOptimizedCloudinaryUrl } from '@/lib/cloudinary-url';

const POPULAR = ['hoodies', 'tees', 'drop 01', 'limited edition'];

/**
 * Global search. Lives in the shared layout, so it has no page to hand it the
 * catalog -- it fetches from /api/products on first open and caches for the
 * session. The route is edge-cached for a minute, so repeated opens are cheap.
 */
export default function SearchOverlay() {
  const router = useRouter();
  const { searchOpen, closeSearch } = useUI();

  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState(['hoodies', 'oversized tee', 'drop 01']);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch once, the first time the overlay opens. An empty catalog on failure
  // is better than a blank page: the user can still submit a search.
  useEffect(() => {
    if (!searchOpen || products.length > 0 || loading) return;
    let cancelled = false;
    setLoading(true);
    fetch('/api/products')
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setProducts(data.products ?? []);
      })
      .catch(() => {
        if (!cancelled) setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [searchOpen, products.length, loading]);

  useEffect(() => {
    if (!searchOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeSearch();
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [searchOpen, closeSearch]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4);
    return products.filter((p) =>
      [p.name, p.category, p.collection, p.description].join(' ').toLowerCase().includes(q),
    );
  }, [products, query]);

  const submit = (value) => {
    const v = value.trim();
    if (!v) return;
    setRecent((prev) => [v, ...prev.filter((r) => r !== v)].slice(0, 5));
    closeSearch();
    router.push(`/shop?search=${encodeURIComponent(v)}`);
  };

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-xl">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search products"
        className="w-full max-w-5xl rounded-panel border border-white/10 bg-[#08080c] p-6 shadow-[0_40px_120px_rgba(0,0,0,0.65)] sm:p-8"
      >
        <div className="flex items-center gap-3 border-b border-white/8 pb-4">
          <Search className="h-5.5 w-5.5 text-zinc-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit(query);
            }}
            // eslint-disable-next-line jsx-a11y/no-autofocus
            autoFocus
            aria-label="Search products, collections, drops"
            placeholder="Search products, collections, drops..."
            className="w-full bg-transparent font-sans text-lg text-white outline-none placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={closeSearch}
            aria-label="Close search"
            className="focus-ring inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40 motion-reduce:transition-none"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
          <div className="space-y-6">
            <div>
              <p className="text-label font-semibold uppercase tracking-[0.3em] text-zinc-400">
                Recent Searches
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {recent.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="focus-ring inline-flex items-center min-h-[36px] rounded-full border border-white/10 bg-white/3 px-3.5 py-1.5 text-xs text-zinc-300 hover:text-white"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-label font-semibold uppercase tracking-[0.3em] text-zinc-400">
                Popular Searches
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {POPULAR.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => submit(item)}
                    className="focus-ring inline-flex items-center min-h-[36px] rounded-full border border-red-500/40 bg-red-500/10 px-3.5 py-1.5 text-xs text-red-400"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-label font-semibold uppercase tracking-[0.3em] text-zinc-400">
                Suggested Products
              </p>
              <button
                type="button"
                onClick={() => submit(query)}
                className="focus-ring rounded-full px-2 text-xs font-semibold uppercase tracking-wider text-red-400 hover:text-white"
              >
                Run Search Query
              </button>
            </div>

            {loading ? (
              <div className="rounded-modal border border-dashed border-white/8 bg-white/3 p-12 text-center text-xs uppercase tracking-widest text-zinc-400">
                Loading catalog…
              </div>
            ) : filtered.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {filtered.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    onClick={closeSearch}
                    className="focus-ring group flex gap-3 rounded-2xl border border-white/8 bg-white/3 p-3 text-left transition duration-300 hover:border-red-500/40 motion-reduce:transition-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getOptimizedCloudinaryUrl(p.image, 'thumb')}
                      alt=""
                      className="h-16 w-14 shrink-0 rounded-xl border border-white/5 bg-black object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold uppercase tracking-wide text-white">{p.name}</p>
                      <p className="mt-0.5 text-label text-zinc-400">{p.collection}</p>
                      <Price paise={p.pricePaise} className="mt-1 block text-xs font-bold text-red-400" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-modal border border-dashed border-white/8 bg-white/3 p-12 text-center text-xs uppercase tracking-widest text-zinc-400">
                No matching product drops
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
