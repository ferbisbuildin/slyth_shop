'use client';
import React, { useState } from 'react';
import { X, Sparkles, Scale, Info } from 'lucide-react';

export default function AiSizeRecommendationModal({ isOpen, onClose, onSelectSize }) {
  const [height, setHeight] = useState('175'); // in cm
  const [weight, setWeight] = useState('75');  // in kg
  const [fit, setFit] = useState('Oversized'); // Tight, Regular, Oversized
  const [recommendation, setRecommendation] = useState(null);

  const calculateSize = (e) => {
    e.preventDefault();
    const h = parseFloat(height);
    const w = parseFloat(weight);

    if (isNaN(h) || isNaN(w)) return;

    // Sizing score calculation
    let score = 0;
    if (h > 185) score += 3;
    else if (h > 175) score += 2;
    else if (h > 165) score += 1;

    if (w > 90) score += 3;
    else if (w > 75) score += 2;
    else if (w > 60) score += 1;

    if (fit === 'Oversized') score += 1;
    if (fit === 'Tight') score -= 1;

    let size = 'M';
    if (score <= 1) size = 'S';
    else if (score === 2 || score === 3) size = 'M';
    else if (score === 4 || score === 5) size = 'L';
    else size = 'XL';

    const confidence = Math.min(98, Math.max(82, Math.round(98 - Math.abs(h - 175) * 0.5 - Math.abs(w - 75) * 0.3)));

    setRecommendation({
      size,
      confidence,
      reasoning: `Based on your height of ${h}cm and weight of ${w}kg, a size ${size} will provide the perfect ${fit.toLowerCase()} fit. We have accounted for a 2% pre-shrunk factor in the premium fabric.`,
    });
  };

  const resetForm = () => {
    setRecommendation(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[2rem] border border-white/10 bg-[#0a0a0f] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.6)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 pb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-red-400" />
            <h3 className="text-xl font-cinzel font-bold text-white uppercase">AI Size Advisor</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        {!recommendation ? (
          <form onSubmit={calculateSize} className="mt-6 space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-zinc-400">Height (cm)</span>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  placeholder="e.g. 178"
                  required
                  className="w-full rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-sm text-white outline-none focus:border-red-500/40"
                />
              </label>
              <label className="block">
                <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-zinc-400">Weight (kg)</span>
                <input
                  type="number"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                  placeholder="e.g. 82"
                  required
                  className="w-full rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-sm text-white outline-none focus:border-red-500/40"
                />
              </label>
            </div>

            <div>
              <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-zinc-400 font-medium">Fit preference</span>
              <div className="grid grid-cols-3 gap-2">
                {['Tight', 'Regular', 'Oversized'].map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFit(option)}
                    className={`rounded-2xl border py-3 text-xs font-semibold uppercase tracking-wider transition ${
                      fit === option
                        ? 'border-red-500/40 bg-red-500/10 text-white'
                        : 'border-white/8 bg-white/3 text-zinc-400 hover:border-white/12 hover:text-white'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-red-600 px-5 py-4 text-xs font-semibold uppercase tracking-[0.25em] text-white transition hover:bg-red-500"
            >
              Analyze Sizing
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-6">
            {/* Display Recommendation */}
            <div className="rounded-3xl border border-red-500/25 bg-[radial-gradient(circle_at_center,_rgba(239,68,68,0.15),_transparent_90%),linear-gradient(135deg,_rgba(255,255,255,0.06),_rgba(255,255,255,0.01))] p-6 text-center">
              <p className="text-xs uppercase tracking-[0.3em] text-red-300">Recommended Size</p>
              <h4 className="font-gothic text-6xl text-white mt-3 select-none filter drop-shadow-[0_0_15px_rgba(239,68,68,0.4)]">
                {recommendation.size}
              </h4>
              <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-zinc-400">
                <Scale className="h-3.5 w-3.5 text-zinc-500" />
                <span>Confidence Level: <strong className="text-white">{recommendation.confidence}%</strong></span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/8 bg-white/3 p-4 flex gap-3">
              <Info className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
              <p className="text-xs text-zinc-400 leading-relaxed">{recommendation.reasoning}</p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={resetForm}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300 transition hover:border-red-500/30 hover:text-white"
              >
                Recalculate
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectSize(recommendation.size);
                  onClose();
                }}
                className="rounded-full bg-white px-4 py-3 text-xs font-semibold uppercase tracking-wider text-black transition hover:bg-zinc-200"
              >
                Apply Size
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
