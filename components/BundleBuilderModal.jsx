'use client';
import React, { useState } from 'react';
import { X, Check, ShieldCheck, ShoppingBag } from 'lucide-react';
import { formatPrice } from '@/utils/format';
const slythOriginal = '/images/slyth_original.webp';
const liftersClub = '/images/lifters_club.webp';
const ridersClub = '/images/riders_club.webp';
const rebelsClub = '/images/rebels_club.webp';

const tees = [
  { id: 1, name: 'Snakeprint Oversized Tee', pricePaise: 189900, img: slythOriginal },
  { id: 3, name: 'Riders Club Relaxed Tee', pricePaise: 169900, img: ridersClub },
];

const hoodies = [
  { id: 2, name: 'Iron Club Heavy Hoodie', pricePaise: 349900, img: liftersClub },
  { id: 8, name: 'Lifter Zip Jacket', pricePaise: 319900, img: liftersClub },
];

const accessories = [
  { id: 4, name: 'Rebels Utility Cap', pricePaise: 89900, img: rebelsClub },
  { id: 6, name: 'Training Tote Bag', pricePaise: 129900, img: slythOriginal },
];

export default function BundleBuilderModal({ isOpen, onClose, onAddBundle }) {
  const [selectedTee, setSelectedTee] = useState(tees[0]);
  const [teeSize, setTeeSize] = useState('M');
  const [selectedHoodie, setSelectedHoodie] = useState(hoodies[0]);
  const [hoodieSize, setHoodieSize] = useState('L');
  const [selectedAcc, setSelectedAcc] = useState(accessories[0]);

  if (!isOpen) return null;

  const originalPricePaise = selectedTee.pricePaise + selectedHoodie.pricePaise + selectedAcc.pricePaise;
  // 18% off, rounded down to a whole rupee. 82% of ₹6,297 is ₹5,163.54, and a
  // storefront quoting a paise remainder looks broken. Rounding down favours
  // the customer by at most 99 paise.
  const bundlePricePaise = Math.floor((originalPricePaise * 0.82) / 100) * 100;
  const savingsPaise = originalPricePaise - bundlePricePaise;

  const handleAddBundle = () => {
    const bundleItem = {
      id: `bundle-${Date.now()}`,
      name: `Gym Bundle (Custom)`,
      pricePaise: bundlePricePaise,
      isBundle: true,
      details: `${selectedTee.name} (${teeSize}) + ${selectedHoodie.name} (${hoodieSize}) + ${selectedAcc.name}`,
      image: selectedHoodie.img,
    };
    onAddBundle(bundleItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 px-4 py-6 backdrop-blur-md">
      <div className="w-full max-w-4xl rounded-modal border border-white/10 bg-[#09090c] p-6 shadow-[0_20px_100px_rgba(0,0,0,0.7)] flex flex-col h-[90vh] md:h-auto overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 pb-4">
          <div>
            <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase">Save 18% instantly</span>
            <h3 className="text-2xl font-gothic tracking-wider uppercase text-white mt-1">Gym Uniform Bundle Builder</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content columns */}
        <div className="mt-6 grid gap-6 md:grid-cols-[1.2fr_0.8fr] flex-1 overflow-y-auto pr-1">
          {/* Step selections */}
          <div className="space-y-6">
            {/* Step 1: Select Tee */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-white">1. Choose Training Tee</h4>
                <div className="flex gap-1.5">
                  {['S', 'M', 'L', 'XL'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setTeeSize(s)}
                      className={`h-7 w-7 rounded-full border text-label font-semibold transition ${
                        teeSize === s
                          ? 'border-red-500 bg-red-500/10 text-white'
                          : 'border-white/10 bg-white/3 text-zinc-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {tees.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTee(t)}
                    className={`relative flex flex-col items-center rounded-2xl border p-4 text-center transition ${
                      selectedTee.id === t.id
                        ? 'border-red-500/40 bg-red-500/10 text-white'
                        : 'border-white/8 bg-white/3 text-zinc-400'
                    }`}
                  >
                    <img src={t.img} alt={t.name} className="h-28 w-auto object-cover rounded-xl mb-3" />
                    <p className="text-xs font-semibold">{t.name}</p>
                    {selectedTee.id === t.id && (
                      <span className="absolute top-2 right-2 rounded-full bg-red-500 p-0.5 text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Select Hoodie */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-white">2. Choose Heavyweight Hoodie</h4>
                <div className="flex gap-1.5">
                  {['M', 'L', 'XL'].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setHoodieSize(s)}
                      className={`h-7 w-7 rounded-full border text-label font-semibold transition ${
                        hoodieSize === s
                          ? 'border-red-500 bg-red-500/10 text-white'
                          : 'border-white/10 bg-white/3 text-zinc-400'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {hoodies.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setSelectedHoodie(h)}
                    className={`relative flex flex-col items-center rounded-2xl border p-4 text-center transition ${
                      selectedHoodie.id === h.id
                        ? 'border-red-500/40 bg-red-500/10 text-white'
                        : 'border-white/8 bg-white/3 text-zinc-400'
                    }`}
                  >
                    <img src={h.img} alt={h.name} className="h-28 w-auto object-cover rounded-xl mb-3" />
                    <p className="text-xs font-semibold">{h.name}</p>
                    {selectedHoodie.id === h.id && (
                      <span className="absolute top-2 right-2 rounded-full bg-red-500 p-0.5 text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Select Accessory */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold uppercase tracking-wider text-white">3. Choose Gear Accessory</h4>
              <div className="grid grid-cols-2 gap-4">
                {accessories.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedAcc(a)}
                    className={`relative flex flex-col items-center rounded-2xl border p-4 text-center transition ${
                      selectedAcc.id === a.id
                        ? 'border-red-500/40 bg-red-500/10 text-white'
                        : 'border-white/8 bg-white/3 text-zinc-400'
                    }`}
                  >
                    <img src={a.img} alt={a.name} className="h-28 w-auto object-cover rounded-xl mb-3" />
                    <p className="text-xs font-semibold">{a.name}</p>
                    {selectedAcc.id === a.id && (
                      <span className="absolute top-2 right-2 rounded-full bg-red-500 p-0.5 text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pricing Summary Side Card */}
          <div className="rounded-modal border border-white/8 bg-white/3 p-6 flex flex-col justify-between h-fit sticky top-0 space-y-6 shadow-md">
            <div>
              <h4 className="text-base font-semibold text-white uppercase tracking-wider pb-3 border-b border-white/8">
                Your Gym Bundle
              </h4>
              <ul className="mt-4 space-y-3 text-xs text-zinc-400 leading-snug">
                <li className="flex justify-between"><span>{selectedTee.name} ({teeSize})</span><span className="text-white">{formatPrice(selectedTee.pricePaise)}</span></li>
                <li className="flex justify-between"><span>{selectedHoodie.name} ({hoodieSize})</span><span className="text-white">{formatPrice(selectedHoodie.pricePaise)}</span></li>
                <li className="flex justify-between"><span>{selectedAcc.name}</span><span className="text-white">{formatPrice(selectedAcc.pricePaise)}</span></li>
              </ul>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/8">
              <div className="flex justify-between text-xs text-zinc-400">
                <span>Original Price</span>
                <span className="line-through">{formatPrice(originalPricePaise)}</span>
              </div>
              <div className="flex justify-between text-xs text-red-400">
                <span>Bundle Saving</span>
                <span>-{formatPrice(savingsPaise)}</span>
              </div>
              <div className="flex justify-between items-center text-white font-bold">
                <span className="text-sm">Bundle Price</span>
                <span className="text-2xl text-red-500 filter drop-shadow-[0_0_10px_rgba(239,68,68,0.4)]">
                  {formatPrice(bundlePricePaise)}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-xl border border-green-500/25 bg-green-500/10 p-3.5 flex gap-2">
                <ShieldCheck className="h-5 w-5 text-green-400 shrink-0" />
                <span className="text-label text-green-200 leading-relaxed">
                  Fast shipping + free gym decals included with bundle drop purchase.
                </span>
              </div>
              <button
                type="button"
                onClick={handleAddBundle}
                className="w-full rounded-full bg-red-600 px-5 py-4 text-xs font-semibold uppercase tracking-[0.3em] text-white transition hover:bg-red-500 flex items-center justify-center gap-2"
              >
                <ShoppingBag className="h-4 w-4" /> Add Bundle to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
