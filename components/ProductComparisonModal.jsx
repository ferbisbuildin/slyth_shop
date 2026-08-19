'use client';
import React from 'react';
import { X, Scale, Info } from 'lucide-react';
import { formatPrice } from '@/utils/format';
const slythOriginal = '/images/slyth_original.webp';
const liftersClub = '/images/lifters_club.webp';
const ridersClub = '/images/riders_club.webp';
const rebelsClub = '/images/rebels_club.webp';
const heroAthlete = '/images/hero_athlete.webp';

const products = [
  {
    id: 1,
    name: 'Snakeprint Oversized Tee',
    pricePaise: 189900,
    category: 'Tees',
    collection: 'Drop 01',
    stock: 'In stock',
    image: slythOriginal,
    rating: 4.9,
    gsm: '240 GSM heavy cotton',
    sizes: 'S, M, L, XL',
  },
  {
    id: 2,
    name: 'Iron Club Heavy Hoodie',
    pricePaise: 349900,
    category: 'Hoodies',
    collection: 'Limited Edition',
    stock: 'In stock',
    image: liftersClub,
    rating: 5,
    gsm: '380 GSM fleece cotton',
    sizes: 'M, L, XL',
  },
  {
    id: 3,
    name: 'Riders Club Relaxed Tee',
    pricePaise: 169900,
    category: 'Tees',
    collection: 'Drop 02',
    stock: 'Low stock',
    image: ridersClub,
    rating: 4.8,
    gsm: '200 GSM relaxed cotton',
    sizes: 'S, M, L, XL',
  },
  {
    id: 4,
    name: 'Rebels Utility Cap',
    pricePaise: 89900,
    category: 'Accessories',
    collection: 'Sale Collection',
    stock: 'In stock',
    image: rebelsClub,
    rating: 4.7,
    gsm: 'Cotton Drill structured',
    sizes: 'One size',
  },
  {
    id: 5,
    name: 'Core Performance Oversized Hoodie',
    pricePaise: 379900,
    category: 'Oversized',
    collection: 'Summer Collection',
    stock: 'In stock',
    image: heroAthlete,
    rating: 5,
    gsm: '400 GSM heavyweight fleece',
    sizes: 'M, L, XL',
  },
];

export default function ProductComparisonModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-md">
      <div className="w-full max-w-5xl rounded-modal border border-white/10 bg-[#09090c] p-6 shadow-[0_20px_100px_rgba(0,0,0,0.7)] flex flex-col h-[90vh] md:h-auto overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 pb-4">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-red-400" />
            <h3 className="text-2xl font-gothic tracking-wider uppercase text-white">Compare Uniform Specs</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Comparison Table / Grid */}
        <div className="mt-6 flex-1 overflow-x-auto overflow-y-hidden pb-4">
          <div className="min-w-[800px] grid grid-cols-5 gap-4">
            {/* Specs Labels Column */}
            <div className="space-y-4 text-xs font-semibold tracking-wider text-zinc-500 uppercase pt-24">
              <div className="h-20 border-b border-white/5 flex items-center">Collection</div>
              <div className="h-10 border-b border-white/5 flex items-center">Price</div>
              <div className="h-10 border-b border-white/5 flex items-center">Fabric Weight</div>
              <div className="h-10 border-b border-white/5 flex items-center">Rating</div>
              <div className="h-10 border-b border-white/5 flex items-center">Available Sizes</div>
              <div className="h-10 border-b border-white/5 flex items-center">Availability</div>
            </div>

            {/* Product Columns */}
            {products.slice(0, 4).map((p) => (
              <div key={p.id} className="rounded-modal border border-white/8 bg-white/3 p-4 flex flex-col items-center text-center">
                <img src={p.image} alt={p.name} className="h-20 w-auto object-cover rounded-xl bg-black border border-white/5 mb-3" />
                <h4 className="text-xs font-bold text-white uppercase tracking-wider h-12 leading-snug flex items-center justify-center">
                  {p.name}
                </h4>

                <div className="w-full mt-4 space-y-4 text-xs text-zinc-300">
                  <div className="h-20 border-t border-white/5 flex items-center justify-center text-red-400 uppercase tracking-widest text-label">
                    {p.collection}
                  </div>
                  <div className="h-10 border-t border-white/5 flex items-center justify-center font-semibold text-white">
                    {formatPrice(p.pricePaise)}
                  </div>
                  <div className="h-10 border-t border-white/5 flex items-center justify-center text-zinc-400">
                    {p.gsm}
                  </div>
                  <div className="h-10 border-t border-white/5 flex items-center justify-center text-red-400">
                    ★ {p.rating} / 5.0
                  </div>
                  <div className="h-10 border-t border-white/5 flex items-center justify-center text-zinc-400">
                    {p.sizes}
                  </div>
                  <div className={`h-10 border-t border-white/5 flex items-center justify-center font-medium ${
                    p.stock.includes('Low') ? 'text-yellow-400' : 'text-green-400'
                  }`}>
                    {p.stock}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer info */}
        <div className="mt-4 rounded-2xl border border-white/8 bg-white/3 p-3 flex gap-2 items-center">
          <Info className="h-4 w-4 text-red-400 shrink-0" />
          <p className="text-label text-zinc-500 leading-normal">
            All Slyth products are constructed using premium combed cotton yarns. Ribbed collars feature double-needle stitching to retain shape through rigorous workouts and wash cycles.
          </p>
        </div>
      </div>
    </div>
  );
}
