'use client';
import React, { useState, useMemo, useEffect } from 'react';
import { Filter, Star, ShoppingBag, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatPrice } from '@/utils/format';

const categoryOptions = ['All', 'Tees', 'Hoodies', 'Oversized', 'Accessories'];
const collectionOptions = ['All', 'Summer Collection', 'Drop 01', 'Drop 02', 'Limited Edition', 'Sale Collection'];
const colorOptions = ['All', 'Black', 'Charcoal', 'Stone', 'Ash', 'Olive'];
const sizeOptions = ['All', 'XS', 'S', 'M', 'L', 'XL', 'One size'];
const sortOptions = [
  { label: 'Newest Releases', value: 'newest' },
  { label: 'Best Selling First', value: 'best' },
  { label: 'Price: Low to High', value: 'low' },
  { label: 'Price: High to Low', value: 'high' },
];

export default function ShopView({
  products,
  onAddToCart,
  onOpenProduct,
  wishlistIds,
  onToggleWishlist,
  initialFilters = {},
}) {
  const [searchVal, setSearchVal] = useState(initialFilters.search || '');
  const [category, setCategory] = useState(initialFilters.category || 'All');
  const [collection, setCollection] = useState(initialFilters.collection || 'All');
  const [color, setColor] = useState('All');
  const [size, setSize] = useState('All');
  // Paise. ₹5,000 ceiling; the slider steps in ₹100 increments.
  const [maxPricePaise, setMaxPricePaise] = useState(500000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortKey, setSortKey] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  // Sync category if prop initialFilters changes
  useEffect(() => {
    if (initialFilters.category) {
      setCategory(initialFilters.category);
    }
    if (initialFilters.collection) {
      setCollection(initialFilters.collection);
    }
  }, [initialFilters]);

  const filteredProducts = useMemo(() => {
    const q = searchVal.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch = !q || [p.name, p.category, p.collection, p.description].join(' ').toLowerCase().includes(q);
      const matchesCat = category === 'All' || p.category === category;
      const matchesColl = collection === 'All' || p.collection === collection;
      const matchesCol = color === 'All' || p.color === color;
      const matchesSize = size === 'All' || p.sizes.includes(size);
      const matchesPrice = p.pricePaise <= maxPricePaise;
      const matchesStock = !inStockOnly || p.stock === 'In stock';

      return matchesSearch && matchesCat && matchesColl && matchesCol && matchesSize && matchesPrice && matchesStock;
    });
  }, [products, searchVal, category, collection, color, size, maxPricePaise, inStockOnly]);

  const sortedProducts = useMemo(() => {
    const arr = [...filteredProducts];
    if (sortKey === 'best') return arr.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller));
    if (sortKey === 'low') return arr.sort((a, b) => a.pricePaise - b.pricePaise);
    if (sortKey === 'high') return arr.sort((a, b) => b.pricePaise - a.pricePaise);
    return arr; // already ordered by created_at from the query
  }, [filteredProducts, sortKey]);

  // Pagination logic (6 items per page)
  const itemsPerPage = 6;
  const totalPages = Math.ceil(sortedProducts.length / itemsPerPage) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedProducts.slice(start, start + itemsPerPage);
  }, [sortedProducts, currentPage]);

  const clearFilters = () => {
    setSearchVal('');
    setCategory('All');
    setCollection('All');
    setColor('All');
    setSize('All');
    setMaxPricePaise(500000);
    setInStockOnly(false);
    setSortKey('newest');
    setCurrentPage(1);
  };

  // Simulate loading state when filters change
  const triggerFiltersUpdate = (action) => {
    setLoading(true);
    setCurrentPage(1);
    const timer = setTimeout(() => {
      action();
      setLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Catalog
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Browse Uniforms</h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Apply filters to browse our limited active apparel cuts, heavy hoodies, and streetwear gear.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Filters Sidebar */}
        <aside className="h-fit rounded-modal border border-white/8 bg-white/3 p-5 space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-white">Filters</h3>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs text-red-400 hover:text-white uppercase tracking-wider font-semibold"
            >
              Reset
            </button>
          </div>

          <div className="space-y-5">
            {/* Search Query */}
            <div>
              <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1.5 font-semibold">
                Search Query
              </label>
              <input
                type="text"
                value={searchVal}
                onChange={(e) => setSearchVal(e.target.value)}
                placeholder="Tees, hoodies, caps..."
                className="w-full rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
              />
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1.5 font-semibold">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => triggerFiltersUpdate(() => setCategory(e.target.value))}
                className="w-full rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-zinc-950">{opt}</option>
                ))}
              </select>
            </div>

            {/* Collection Select */}
            <div>
              <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1.5 font-semibold">
                Collection
              </label>
              <select
                value={collection}
                onChange={(e) => triggerFiltersUpdate(() => setCollection(e.target.value))}
                className="w-full rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
              >
                {collectionOptions.map((opt) => (
                  <option key={opt} value={opt} className="bg-zinc-950">{opt}</option>
                ))}
              </select>
            </div>

            {/* Color Selector */}
            <div>
              <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1.5 font-semibold">
                Color
              </label>
              <div className="flex flex-wrap gap-1.5">
                {colorOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => triggerFiltersUpdate(() => setColor(opt))}
                    className={`rounded-full border px-3 py-1.5 text-label font-semibold tracking-wider uppercase transition ${
                      color === opt
                        ? 'border-red-500/40 bg-red-500/10 text-white'
                        : 'border-white/10 bg-white/3 text-zinc-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Options */}
            <div>
              <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1.5 font-semibold">
                Sizes
              </label>
              <div className="flex flex-wrap gap-1.5">
                {sizeOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => triggerFiltersUpdate(() => setSize(opt))}
                    className={`rounded-full border px-3 py-1.5 text-label font-semibold tracking-wider uppercase transition ${
                      size === opt
                        ? 'border-red-500/40 bg-red-500/10 text-white'
                        : 'border-white/10 bg-white/3 text-zinc-400'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Slider */}
            <div>
              <div className="flex justify-between text-label uppercase tracking-wider text-zinc-500 mb-1.5 font-semibold">
                <span>Max Price</span>
                <span className="text-white">{formatPrice(maxPricePaise)}</span>
              </div>
              <input
                type="range"
                aria-label="Maximum price"
                min="80000"
                max="500000"
                step="10000"
                value={maxPricePaise}
                onChange={(e) => setMaxPricePaise(parseInt(e.target.value, 10))}
                className="focus-ring h-1 w-full rounded-lg bg-zinc-800 accent-red-500"
              />
            </div>

            {/* Stock Toggle */}
            <div className="pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => triggerFiltersUpdate(() => setInStockOnly(e.target.checked))}
                  className="rounded border-white/10 bg-black/45 text-red-400 focus:ring-0"
                />
                <span className="text-label sm:text-xs uppercase tracking-widest text-zinc-300">
                  In Stock Only
                </span>
              </label>
            </div>
          </div>
        </aside>

        {/* Product listing side */}
        <div className="space-y-6">
          {/* Top Sort / Stats Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-modal border border-white/8 bg-white/3 p-4">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Filter className="h-4 w-4 text-red-500" />
              <span>
                Showing <strong>{sortedProducts.length}</strong> items
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-label uppercase tracking-wider text-zinc-500 font-semibold">Sort By</span>
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value)}
                className="rounded-2xl border border-white/10 bg-black/45 px-3 py-1.5 text-xs text-white outline-none focus:border-red-500/40"
              >
                {sortOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-zinc-950">{opt.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Grid Render */}
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="animate-pulse rounded-modal border border-white/8 bg-white/3 p-4 space-y-4">
                  <div className="aspect-[4/5] w-full bg-white/5 rounded-2xl" />
                  <div className="h-4 w-2/3 bg-white/5 rounded" />
                  <div className="h-3 w-1/3 bg-white/5 rounded" />
                  <div className="h-8 w-full bg-white/5 rounded-full" />
                </div>
              ))}
            </div>
          ) : sortedProducts.length === 0 ? (
            <div className="rounded-panel border border-dashed border-white/10 bg-white/3 p-12 text-center">
              <h3 className="text-xl font-semibold text-white uppercase tracking-wider">No matching drops found</h3>
              <p className="mt-2 text-xs text-zinc-500 max-w-sm mx-auto">
                No items match your selected parameters. Try widening your price filter or selecting another category.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-6 rounded-full bg-red-600 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.3em] text-white hover:bg-red-500"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 animate-fade-in">
              {paginatedProducts.map((p) => {
                const wishlisted = wishlistIds.includes(p.id);
                return (
                  <div key={p.id} className="group relative overflow-hidden rounded-modal border border-white/8 bg-white/3 hover:border-red-500/40 transition hover:-translate-y-1 duration-300 flex flex-col justify-between shadow-md">
                    <button type="button" onClick={() => onOpenProduct(p.slug)} className="relative block w-full text-left">
                      <div className="relative aspect-[4/5] overflow-hidden">
                        <img src={p.image} alt={p.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                        <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
                          <span className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-micro uppercase tracking-widest text-red-400">
                            {p.badge}
                          </span>
                          <span className="rounded-full border border-white/10 bg-black/80 px-3 py-1 text-micro uppercase tracking-widest text-zinc-300">
                            {p.collection}
                          </span>
                        </div>
                        <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-label uppercase tracking-[0.3em] text-zinc-400">{p.category}</p>
                            <h3 className="mt-0.5 text-sm sm:text-base font-semibold text-white">{p.name}</h3>
                          </div>
                          <div className="rounded-full bg-black/80 border border-white/10 px-2.5 py-1 text-xs text-white">
                            {formatPrice(p.pricePaise)}
                          </div>
                        </div>
                      </div>
                    </button>
                    <div className="flex items-center justify-between gap-3 border-t border-white/8 px-4 py-3 bg-black/10">
                      <button
                        type="button"
                        onClick={() => {
                          // Quick Add: attach a real variant, or open the
                          // product if nothing is in stock. A line with no
                          // variantId is silently dropped at checkout.
                          const variant = (p.variants ?? []).find((v) => v.stockQty > 0) ?? (p.variants ?? [])[0];
                          if (!variant) {
                            onOpenProduct(p.slug);
                            return;
                          }
                          onAddToCart({
                            ...p,
                            variantId: variant.id,
                            sku: variant.sku,
                            selectedSize: variant.size,
                            selectedColor: p.color ?? 'Black',
                            qty: 1,
                          });
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-500"
                      >
                        Quick Add
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(p.id)}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
                          wishlisted
                            ? 'border-red-500/40 bg-red-500/10 text-red-400'
                            : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white hover:border-red-500/40'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/5 pt-6">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-zinc-300 hover:text-white transition disabled:opacity-40 disabled:pointer-events-none"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <span className="text-xs text-zinc-500">
                Page <strong className="text-white">{currentPage}</strong> of <strong className="text-white">{totalPages}</strong>
              </span>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs text-zinc-300 hover:text-white transition disabled:opacity-40 disabled:pointer-events-none"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
