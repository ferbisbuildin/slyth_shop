'use client';
import React, { useState, useEffect } from 'react';

export default function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('slyth_cookie_consent');
    if (!consent) {
      // delay display for premium feeling
      const timer = setTimeout(() => setIsVisible(true), 2500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('slyth_cookie_consent', 'accepted');
    setIsVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem('slyth_cookie_consent', 'declined');
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-6 left-6 right-6 md:left-1/2 md:right-auto md:w-[600px] md:-translate-x-1/2 z-50 rounded-modal border border-white/8 bg-[#07070a]/95 backdrop-blur-xl p-5 shadow-[0_20px_60px_rgba(0,0,0,0.5)] transition-all duration-500 animate-slide-up">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex-1 space-y-1">
          <h4 className="font-cinzel text-xs uppercase tracking-widest text-white font-bold">Cookie Policy & Consent</h4>
          <p className="font-sans text-xs text-zinc-400 leading-relaxed">
            We use cookies to optimize website performance, measure traffic, and supply personalized shopping experiences. By clicking "Accept All", you agree to our storage policies.
          </p>
        </div>
        <div className="flex shrink-0 gap-2 w-full md:w-auto justify-end">
          <button
            type="button"
            onClick={handleDecline}
            className="inline-flex items-center justify-center min-h-[44px] rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold text-zinc-300 transition hover:border-red-500/40 hover:text-white focus-ring"
          >
            Decline
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="inline-flex items-center justify-center min-h-[44px] rounded-full bg-red-600 px-6 py-2.5 text-xs font-semibold text-white transition hover:bg-red-500 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] focus-ring"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
