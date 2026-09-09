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

  if (timeLeft === null) {
    return <span className="text-micro uppercase tracking-widest text-amber-400">Drop ended — new drop soon</span>;
  }

  return (
    <div className="flex gap-2 sm:gap-4 items-center justify-center font-cinzel text-xs tracking-wider">
      {Object.entries(timeLeft).map(([unit, value]) => (
        <div key={unit} className="flex items-center">
          <div className="flex flex-col items-center">
            <span className="text-sm sm:text-base font-bold text-red-500 filter drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]">
              {addLeadingZero(value)}
            </span>
            <span className="text-micro uppercase tracking-widest text-zinc-500 mt-0.5">{unit[0]}</span>
          </div>
          {unit !== 'seconds' && (
            <span className="mx-1 text-zinc-400 text-sm font-semibold self-start mt-0.5">:</span>
          )}
        </div>
      ))}
    </div>
  );
}
