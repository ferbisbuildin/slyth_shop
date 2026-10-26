'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatPrice } from '@/utils/format';
import { getOptimizedCloudinaryUrl } from '@/lib/cloudinary-url';

const DROP_TABS = ['All Drops', 'Drop 01', 'Drop 02', 'Summer Collection', 'Limited Edition', 'Sale Collection'];

export default function CollectionsView({ products = [] }) {
  const [selectedDrop, setSelectedDrop] = useState('All Drops');

  const filteredProducts = useMemo(() => {
    if (!Array.isArray(products) || products.length === 0) return [];
    if (selectedDrop === 'All Drops') return products;
    return products.filter((p) => p.collection === selectedDrop);
  }, [products, selectedDrop]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Catalog Drops
        </span>
        <h1 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">
          New Drop Collections
        </h1>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Uncompromising activewear and streetwear cuts engineered for riders, lifters, and rebels.
        </p>

        {/* Drop Filter Tabs */}
        <div className="flex flex-wrap gap-2 mt-6">
          {DROP_TABS.map((drop) => (
            <button
              key={drop}
              type="button"
              onClick={() => setSelectedDrop(drop)}
              className={`rounded-full border px-4 py-2 font-cinzel text-xs font-bold tracking-widest uppercase transition ${
                selectedDrop === drop
                  ? 'border-red-500 bg-red-600/20 text-white shadow-[0_0_12px_rgba(239,68,68,0.3)]'
                  : 'border-white/10 bg-black/50 text-zinc-400 hover:border-white/20 hover:text-white'
              }`}
            >
              {drop}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Designs */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-panel border border-dashed border-white/10 bg-white/3 p-12 text-center">
          <h3 className="text-lg font-semibold text-white uppercase tracking-wider">No drops found in this collection</h3>
          <p className="mt-2 text-xs text-zinc-500">Select another drop tab or browse all catalog drops.</p>
          <button
            type="button"
            onClick={() => setSelectedDrop('All Drops')}
            className="mt-4 rounded-full bg-red-600 px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 transition"
          >
            View All Drops
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 animate-fade-in">
          {filteredProducts.map((p) => (
            <Link
              key={p.id}
              href={`/product/${p.slug}`}
              prefetch={true}
              className="group relative overflow-hidden rounded-modal border border-white/8 bg-[#09090c] hover:border-red-500/40 transition hover:-translate-y-1 duration-300 flex flex-col justify-between shadow-lg"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-black">
                <img
                  src={getOptimizedCloudinaryUrl(p.image, 'card')}
                  alt={p.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                  {p.badge && (
                    <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-micro uppercase tracking-widest text-red-400 font-bold">
                      {p.badge}
                    </span>
                  )}
                  <span className="rounded-full border border-white/10 bg-black/80 px-2.5 py-0.5 text-micro uppercase tracking-widest text-zinc-300">
                    {p.collection}
                  </span>
                </div>
              </div>

              <div className="p-5 space-y-2">
                <span className="font-cinzel text-micro tracking-widest text-zinc-400 uppercase font-bold block">
                  {p.category}
                </span>
                <h3 className="text-sm sm:text-base font-semibold text-white uppercase tracking-wider truncate">
                  {p.name}
                </h3>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-sm font-bold text-white">
                    {formatPrice(p.pricePaise)}
                  </span>
                  <span className="text-micro text-zinc-500 font-semibold">+ 5% GST</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-red-400 font-bold pt-2 group-hover:text-white transition">
                  <span>View Design</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
