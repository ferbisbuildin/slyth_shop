'use client';
import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { Filter, Star, ShoppingBag, X, ChevronLeft, ChevronRight, ChevronDown, Search, RotateCcw, SlidersHorizontal, Sparkles, Check } from 'lucide-react';
import { formatPrice } from '@/utils/format';
import { getOptimizedCloudinaryUrl } from '@/lib/cloudinary-url';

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
  availableCategories = [],
  onAddToCart,
  onOpenProduct,
  wishlistIds,
  onToggleWishlist,
  initialFilters = {},
}) {
  const [searchVal, setSearchVal] = useState(initialFilters.search || '');
  const [category, setCategory] = useState(initialFilters.category || 'All');

  const categoryOptions = useMemo(() => {
    if (Array.isArray(availableCategories) && availableCategories.length > 0) {
      const set = new Set(['All', ...availableCategories]);
      return Array.from(set);
    }
    const cats = new Set(['All']);
    (products || []).forEach((p) => {
      if (p.category) cats.add(p.category);
    });
    return Array.from(cats);
  }, [availableCategories, products]);
  const [collection, setCollection] = useState(initialFilters.collection || 'All');
  const [color, setColor] = useState('All');
  const [size, setSize] = useState('All');
  // Paise. ₹5,000 ceiling; the slider steps in ₹100 increments.
  const [maxPricePaise, setMaxPricePaise] = useState(500000);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortKey, setSortKey] = useState('newest');
  const [sortOpen, setSortOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (category !== 'All') count++;
    if (collection !== 'All') count++;
    if (color !== 'All') count++;
    if (size !== 'All') count++;
    if (maxPricePaise < 500000) count++;
    if (inStockOnly) count++;
    return count;
  }, [category, collection, color, size, maxPricePaise, inStockOnly]);

  // Sync category if prop initialFilters changes
  useEffect(() => {
    if (initialFilters.category) {
      setCategory(initialFilters.category);
    }
    if (initialFilters.collection) {
      setCollection(initialFilters.collection);
    }
  }, [initialFilters]);

  // Ensure category falls back to 'All' if a category was deleted by admin
  useEffect(() => {
    if (category !== 'All' && categoryOptions.length > 1 && !categoryOptions.includes(category)) {
      setCategory('All');
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.delete('category');
        window.history.replaceState(null, '', url.pathname + (url.search ? url.search : ''));
      }
    }
  }, [category, categoryOptions]);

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
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('category');
      url.searchParams.delete('collection');
      url.searchParams.delete('search');
      window.history.replaceState(null, '', url.pathname + (url.search ? url.search : ''));
    }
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

  const handleCategoryChange = (newCat) => {
    triggerFiltersUpdate(() => {
      setCategory(newCat);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        if (!newCat || newCat === 'All') {
          url.searchParams.delete('category');
        } else {
          url.searchParams.set('category', newCat);
        }
        window.history.replaceState(null, '', url.pathname + (url.search ? url.search : ''));
      }
    });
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

      {/* Top Bar with Filter & Sort By Together */}
      <div className="relative z-30 mb-6 flex flex-wrap items-center justify-between gap-3 rounded-modal border border-white/10 bg-[#09090c]/90 backdrop-blur-xl p-3 sm:p-4 shadow-lg">
        {/* Left: Filter Toggle Button + Active Count */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((o) => !o)}
            className={`focus-ring inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${
              filtersOpen || activeFilterCount > 0
                ? 'border-red-500/50 bg-red-600/20 text-white shadow-[0_0_12px_rgba(239,68,68,0.25)]'
                : 'border-white/10 bg-black/60 text-zinc-300 hover:border-white/20 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-red-500" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${filtersOpen ? 'rotate-180' : ''}`} />
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-cinzel text-micro uppercase tracking-widest text-zinc-500 hover:text-red-400 transition ml-1"
            >
              Reset
            </button>
          )}

          <div className="hidden md:flex items-center gap-2 pl-3 border-l border-white/10 font-cinzel text-xs text-zinc-400 uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5 text-red-500 animate-pulse" />
            <span>Showing <strong className="text-white font-bold">{sortedProducts.length}</strong> Drops</span>
          </div>
        </div>

        {/* Right: Sort By */}
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden sm:inline font-cinzel text-micro uppercase tracking-[0.2em] text-zinc-400 font-bold">
            SORT BY:
          </span>
          <div className="relative w-40 sm:w-48">
            <button
              type="button"
              onClick={() => setSortOpen((o) => !o)}
              className="w-full flex items-center justify-between rounded-full border border-white/10 bg-black/60 px-3.5 py-2 text-xs font-medium text-white transition hover:border-red-500/50 focus-ring"
            >
              <span className="truncate">{sortOptions.find((o) => o.value === sortKey)?.label}</span>
              <ChevronDown className={`h-3.5 w-3.5 text-red-500 shrink-0 transition-transform duration-200 ${sortOpen ? 'rotate-180' : ''}`} />
            </button>

            {sortOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setSortOpen(false)} />
                <div className="absolute right-0 top-full mt-1.5 z-50 w-48 rounded-2xl border border-white/12 bg-[#0c0c0f] p-1.5 shadow-2xl backdrop-blur-2xl space-y-1 animate-fade-in">
                  {sortOptions.map((opt) => {
                    const isSelected = sortKey === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setSortKey(opt.value);
                          setSortOpen(false);
                        }}
                        className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                          isSelected
                            ? 'bg-red-950/40 border border-red-500/30 text-white font-semibold shadow-[0_0_10px_rgba(239,68,68,0.15)]'
                            : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <span className="truncate">{opt.label}</span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-red-400 shrink-0 ml-1.5" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Filter Panel (without redundant search bar) */}
      {filtersOpen && (
        <aside className="rounded-modal border border-white/10 bg-[#09090c]/95 backdrop-blur-xl p-6 shadow-2xl animate-fade-in mb-8">
          <div className="flex items-center justify-between border-b border-white/8 pb-4 mb-6">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-red-500" />
              <h3 className="font-cinzel text-xs tracking-[0.2em] font-bold uppercase text-white">Filter Parameters</h3>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={clearFilters}
                className="flex items-center gap-1 font-cinzel text-micro text-red-400 hover:text-white uppercase tracking-widest font-semibold transition"
              >
                <RotateCcw className="h-3 w-3" /> Reset All
              </button>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-white/5 hover:text-white transition"
                aria-label="Close filters"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {/* Category Filter Pills */}
            <div>
              <label className="block font-cinzel text-micro uppercase tracking-[0.2em] text-zinc-400 mb-2 font-bold">
                Category
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categoryOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleCategoryChange(opt)}
                    className={`rounded-full border px-3 py-1.5 font-cinzel text-micro font-bold tracking-widest uppercase transition ${
                      category === opt
                        ? 'border-red-500 bg-red-600/20 text-white shadow-[0_0_10px_rgba(239,68,68,0.3)]'
                        : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Collection Select */}
            <div>
              <label className="block font-cinzel text-micro uppercase tracking-[0.2em] text-zinc-400 mb-2 font-bold">
                Collection Drop
              </label>
              <div className="relative z-20">
                <button
                  type="button"
                  onClick={() => setCollectionOpen((o) => !o)}
                  className="w-full flex items-center justify-between rounded-full border border-white/10 bg-black/60 px-4 py-2 text-xs text-white focus-ring transition hover:border-red-500/50"
                >
                  <span>{collection}</span>
                  <ChevronDown className={`h-4 w-4 text-red-500 transition-transform duration-200 ${collectionOpen ? 'rotate-180' : ''}`} />
                </button>

                {collectionOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setCollectionOpen(false)} />
                    <div className="absolute left-0 top-full mt-1.5 z-50 w-full rounded-xl border border-white/10 bg-[#09090c] p-1.5 shadow-2xl backdrop-blur-xl space-y-0.5">
                      {collectionOptions.map((opt) => {
                        const isSelected = collection === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => {
                              triggerFiltersUpdate(() => setCollection(opt));
                              setCollectionOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-xs font-semibold uppercase tracking-wider transition ${
                              isSelected
                                ? 'bg-red-600/20 text-white border border-red-500/30'
                                : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                            }`}
                          >
                            <span>{opt}</span>
                            {isSelected && <Check className="h-3.5 w-3.5 text-red-400 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Color Selector */}
            <div>
              <label className="block font-cinzel text-micro uppercase tracking-[0.2em] text-zinc-400 mb-2 font-bold">
                Color Palette
              </label>
              <div className="flex flex-wrap gap-1.5">
                {colorOptions.map((opt) => {
                  const isSelected = color === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => triggerFiltersUpdate(() => setColor(opt))}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-cinzel text-micro font-bold tracking-widest uppercase transition ${
                        isSelected
                          ? 'border-red-500 bg-red-600/20 text-white shadow-[0_0_10px_rgba(239,68,68,0.3)]'
                          : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      {opt !== 'All' && (
                        <span
                          className="h-2 w-2 rounded-full border border-white/20 shrink-0"
                          style={{
                            backgroundColor:
                              opt === 'Black'
                                ? '#18181b'
                                : opt === 'Charcoal'
                                  ? '#3f3f46'
                                  : opt === 'Stone'
                                    ? '#78716c'
                                    : opt === 'Ash'
                                      ? '#d4d4d8'
                                      : opt === 'Olive'
                                        ? '#3f6212'
                                        : 'transparent',
                          }}
                        />
                      )}
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sizes, Price Slider & Stock Toggle */}
            <div className="space-y-4">
              <div>
                <label className="block font-cinzel text-micro uppercase tracking-[0.2em] text-zinc-400 mb-2 font-bold">
                  Available Sizes
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {sizeOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => triggerFiltersUpdate(() => setSize(opt))}
                      className={`min-w-[32px] rounded-full border px-2.5 py-1 font-sans text-xs font-semibold uppercase tracking-wider transition ${
                        size === opt
                          ? 'border-red-500 bg-red-600/20 text-white shadow-[0_0_10px_rgba(239,68,68,0.3)]'
                          : 'border-white/10 bg-black/40 text-zinc-400 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between font-cinzel text-micro uppercase tracking-[0.2em] text-zinc-400 mb-1.5 font-bold">
                  <span>Max Price</span>
                  <span className="text-red-400 font-bold">{formatPrice(maxPricePaise)}</span>
                </div>
                <input
                  type="range"
                  aria-label="Maximum price"
                  min="80000"
                  max="500000"
                  step="10000"
                  value={maxPricePaise}
                  onChange={(e) => setMaxPricePaise(parseInt(e.target.value, 10))}
                  className="focus-ring h-1.5 w-full rounded-lg bg-zinc-900 accent-red-500 cursor-pointer"
                />
              </div>

              <div className="pt-2 border-t border-white/5">
                <label className="flex items-center gap-2.5 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => triggerFiltersUpdate(() => setInStockOnly(e.target.checked))}
                    className="h-4 w-4 rounded border-white/20 bg-black/60 text-red-600 focus:ring-0 cursor-pointer accent-red-600"
                  />
                  <span className="font-cinzel text-micro uppercase tracking-widest text-zinc-300 group-hover:text-white font-semibold">
                    In Stock Drops Only
                  </span>
                </label>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Active Search / URL Filter Banner */}
      {searchVal && (
        <div className="mb-4 flex items-center gap-2 text-xs text-zinc-400 bg-white/3 border border-white/8 rounded-xl px-4 py-2">
          <span>Search query: <strong className="text-white">"{searchVal}"</strong></span>
          <button
            type="button"
            onClick={() => setSearchVal('')}
            className="rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-0.5 text-micro uppercase tracking-wider text-zinc-300 hover:text-white transition ml-auto"
          >
            Clear Search
          </button>
        </div>
      )}

      {/* Product Listing */}
      <div className="space-y-6">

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
              {products.length === 0 ? (
                <div className="space-y-3 max-w-md mx-auto">
                  <span className="font-cinzel text-micro uppercase tracking-[0.3em] text-red-500 font-bold block">
                    Next Drop Incoming
                  </span>
                  <h3 className="text-xl sm:text-2xl font-gothic text-white uppercase tracking-wider">
                    The Vault is Currently Empty
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Our archive is being refreshed. Real drops will be loaded soon. Check back shortly or follow our community updates.
                  </p>
                </div>
              ) : (
                <>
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
                </>
              )}
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 animate-fade-in">
              {paginatedProducts.map((p) => {
                const wishlisted = wishlistIds.includes(p.id);
                return (
                  <div key={p.id} className="group relative overflow-hidden rounded-modal border border-white/8 bg-white/3 hover:border-red-500/40 transition hover:-translate-y-1 duration-300 flex flex-col justify-between shadow-md">
                    <Link href={`/product/${p.slug}`} prefetch={true} className="relative block w-full text-left">
                      <div className="relative aspect-[4/5] overflow-hidden">
                        <img src={getOptimizedCloudinaryUrl(p.image, 'card')} alt={p.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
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
                    </Link>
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
    </section>
  );
}
