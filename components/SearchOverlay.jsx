'use client';
import React, { useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { formatPrice } from '@/utils/format';

export default function SearchOverlay({ isOpen, onClose, products, onOpenProduct, onNavigate, currency }) {
  const [query, setQuery] = useState('');
  const [recent, setRecent] = useState(['hoodies', 'oversized tee', 'drop 01']);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 4); // Display featured/first 4 if blank
    return products.filter((p) => {
      return [p.name, p.category, p.collection, p.description].join(' ').toLowerCase().includes(q);
    });
  }, [products, query]);

  const handleSearchSubmit = (searchVal) => {
    const val = searchVal.trim();
    if (!val) return;

    // Add to recent searches
    setRecent((prev) => [val, ...prev.filter((r) => r !== val)].slice(0, 5));
    onClose();
    // Navigate to shop with search filters
    onNavigate('shop', { search: val });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 px-4 py-6 backdrop-blur-xl flex items-center justify-center">
      <div className="w-full max-w-5xl rounded-[2.5rem] border border-white/10 bg-[#08080c] p-6 sm:p-8 shadow-[0_40px_120px_rgba(0,0,0,0.65)]">
        {/* Search Bar */}
        <div className="flex items-center gap-3 border-b border-white/8 pb-4">
          <Search className="h-5.5 w-5.5 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSearchSubmit(query);
            }}
            autoFocus
            placeholder="Search products, collections, drops..."
            className="w-full bg-transparent text-lg text-white outline-none placeholder:text-zinc-500 font-sans"
          />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Details Grid */}
        <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
          <div className="space-y-6">
            {/* Recent Searches */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-semibold">
                Recent Searches
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {recent.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="rounded-full border border-white/10 bg-white/3 px-3.5 py-1.5 text-xs text-zinc-300 hover:text-white"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Popular Searches */}
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-semibold">
                Popular Searches
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['hoodies', 'tees', 'drop 01', 'limited edition'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setQuery(item);
                      handleSearchSubmit(item);
                    }}
                    className="rounded-full border border-red-500/20 bg-red-500/10 px-3.5 py-1.5 text-xs text-red-200 hover:border-red-500/40"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Autocomplete Products list */}
          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-[0.25em] text-zinc-500 font-semibold">
                Suggested Products
              </p>
              <button
                type="button"
                onClick={() => handleSearchSubmit(query)}
                className="text-xs text-red-400 hover:text-white uppercase tracking-wider font-semibold"
              >
                Run Search Query
              </button>
            </div>

            {filtered.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {filtered.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenProduct(p.id);
                    }}
                    className="group rounded-2xl border border-white/8 bg-white/3 p-3 flex gap-3 text-left hover:border-red-500/30 transition duration-300"
                  >
                    <img
                      src={p.image}
                      alt={p.name}
                      className="h-16 w-14 object-cover rounded-xl bg-black border border-white/5 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white uppercase tracking-wide truncate">{p.name}</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">{p.collection}</p>
                      <p className="text-xs text-red-400 font-bold mt-1">{formatPrice(p.price, currency)}</p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-white/8 bg-white/3 p-12 text-center text-zinc-500 text-xs uppercase tracking-widest">
                No matching product drops
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
