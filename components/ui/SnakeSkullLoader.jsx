'use client';

import React, { useEffect, useState } from 'react';

const LOADING_TAGLINES = [
  'SHEDDING OLD SKIN...',
  'FORGED IN SILENCE...',
  'BUILT FOR THE UNUSUALS...',
  'PREPARING UNIFORMS...',
];

const middlePartImg = '/images/middle_part.webp';

export default function SnakeSkullLoader({ fullScreen = true, text = '' }) {
  const [taglineIdx, setTaglineIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTaglineIdx((prev) => (prev + 1) % LOADING_TAGLINES.length);
    }, 1800);
    return () => clearInterval(timer);
  }, []);

  const content = (
    <div className="relative flex flex-col items-center justify-center p-6 text-center select-none">
      {/* Background Radial Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-red-600/15 rounded-full blur-3xl pointer-events-none animate-pulse" />

      {/* Graphic & White Rotating Circles Container */}
      <div className="relative w-44 h-44 sm:w-56 sm:h-56 flex items-center justify-center mb-6">
        
        {/* Outer Rotating White Ring Glow */}
        <div className="absolute inset-0 rounded-full border border-white/25 shadow-[0_0_35px_rgba(255,255,255,0.25)] animate-pulse" />

        {/* White Ring Rotating Dashed Circle */}
        <svg className="absolute inset-0 w-full h-full animate-[spin_8s_linear_infinite]" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            stroke="url(#whiteRingGradient)"
            strokeWidth="2.5"
            strokeDasharray="40 10 20 10 60 15"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="whiteRingGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#e4e4e7" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.15" />
            </linearGradient>
          </defs>
        </svg>

        {/* Counter-rotating White Accent Dash */}
        <svg className="absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] animate-[spin_5s_linear_infinite_reverse] opacity-75" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="44"
            fill="none"
            stroke="#ffffff"
            strokeWidth="1.2"
            strokeDasharray="15 35 25 25"
            strokeLinecap="round"
          />
        </svg>

        {/* Custom Snake & Skull Image (/images/MIDDLE PART_.png) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={middlePartImg}
          alt="Slyth Snake & Skull"
          className="relative z-10 w-28 h-28 sm:w-36 sm:h-36 object-contain filter drop-shadow-[0_0_16px_rgba(255,255,255,0.4)]"
        />

        {/* Breathing White Inner Halo */}
        <div className="absolute inset-4 rounded-full border border-white/30 animate-ping opacity-25 pointer-events-none" />
      </div>

      {/* SLYTH Gothic Brand Title */}
      <h2 className="font-gothic text-3xl sm:text-4xl text-white tracking-normal uppercase drop-shadow-[0_0_12px_rgba(239,68,68,0.8)] mb-2">
        SLYTH
      </h2>

      {/* Tagline Cycling Subtitle */}
      <p className="font-cinzel text-xs sm:text-sm text-red-400 tracking-[0.25em] font-semibold uppercase h-6 transition-all duration-500">
        {text || LOADING_TAGLINES[taglineIdx]}
      </p>

      {/* Sleek Animated Progress Bar */}
      <div className="w-48 sm:w-56 h-1 bg-zinc-900 rounded-full mt-4 overflow-hidden border border-white/10 relative">
        <div className="h-full bg-gradient-to-r from-red-700 via-red-500 to-red-700 rounded-full w-full animate-[loadingBar_1.8s_ease-in-out_infinite] shadow-[0_0_10px_rgba(239,68,68,0.8)]" />
      </div>
    </div>
  );

  if (!fullScreen) return content;

  return (
    <div className="fixed inset-0 z-70 flex items-center justify-center bg-[#050507] text-white">
      {content}
    </div>
  );
}
