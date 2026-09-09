'use client';
import React, { useState, useEffect } from 'react';

export default function CountdownTimer({ targetDate = '2026-12-31T23:59:59' }) {
  const calculateTimeLeft = () => {
    const difference = +new Date(targetDate) - +new Date();
    let timeLeft = {};

    if (difference > 0) {
      timeLeft = {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60),
      };
    } else {
      return null; // expired — let caller decide what to show
    }
    return timeLeft;
  };

  // null = expired; initialize as null to avoid hydration mismatch (server renders nothing, client decides)
  const [timeLeft, setTimeLeft] = useState(null);

  useEffect(() => {
    // Compute immediately on mount
    setTimeLeft(calculateTimeLeft());
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const addLeadingZero = (num) => String(num).padStart(2, '0');

  const UNIT_LABELS = {
    days: 'DAYS',
    hours: 'HRS',
    minutes: 'MIN',
    seconds: 'SEC',
  };

  if (timeLeft === null) {
    return <span className="font-cinzel text-xs uppercase tracking-widest text-amber-400 font-bold">Drop ended — new drop soon</span>;
  }

  return (
    <div className="flex gap-1.5 sm:gap-3 items-center justify-center font-cinzel">
      {Object.entries(timeLeft).map(([unit, value], idx, arr) => (
        <React.Fragment key={unit}>
          <div className="flex flex-col items-center">
            <span className="flex items-center justify-center min-w-[34px] sm:min-w-[42px] h-8 sm:h-9 px-1.5 rounded-lg bg-black/70 border border-red-500/40 text-sm sm:text-base md:text-lg font-gothic font-bold text-red-500 shadow-[0_0_12px_rgba(239,68,68,0.4)]">
              {addLeadingZero(value)}
            </span>
            <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-zinc-400 font-bold mt-1">
              {UNIT_LABELS[unit] || unit}
            </span>
          </div>
          {idx < arr.length - 1 && (
            <span className="text-red-500/60 text-sm sm:text-base font-bold pb-4">:</span>
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
