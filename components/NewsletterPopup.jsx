'use client';
import React, { useState, useEffect } from 'react';
import { X, Gift, Mail, Check } from 'lucide-react';

export default function NewsletterPopup() {
  const [isVisible, setIsVisible] = useState(false);
  const [emailVal, setEmailVal] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    const closed = sessionStorage.getItem('slyth_newsletter_closed');
    const signed = localStorage.getItem('slyth_newsletter_subscribed');

    if (!closed && !signed) {
      // Trigger popup after 5 seconds
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleClose = () => {
    sessionStorage.setItem('slyth_newsletter_closed', 'true');
    setIsVisible(false);
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!emailVal) return;
    localStorage.setItem('slyth_newsletter_subscribed', 'true');
    setSubscribed(true);
    setEmailVal('');
    setTimeout(() => {
      setIsVisible(false);
    }, 4000);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-panel border border-white/10 bg-[#09090c] p-6 sm:p-8 text-center shadow-[0_30px_100px_rgba(0,0,0,0.8)]">
        
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close newsletter popup"
          className="absolute top-4 right-4 inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40 focus-ring"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Coupon Icon */}
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-400 mb-4 animate-bounce">
          <Gift className="h-6 w-6" />
        </div>

        {subscribed ? (
          <div className="space-y-4 py-4 animate-fade-in">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-green-500/10 text-green-400">
              <Check className="h-5 w-5" />
            </div>
            <h4 className="text-lg font-bold text-white uppercase tracking-wider">Welcome to the Club</h4>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Your registration is complete. Check your inbox for your active voucher code: <strong className="text-white">SLYTHVIP10</strong>.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <span className="font-cinzel text-micro tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
                LIMITED RUN DROPS
              </span>
              <h3 className="text-2xl font-gothic tracking-wider uppercase text-white leading-tight">
                Unlock 10% Off
              </h3>
              <p className="text-xs text-zinc-300 mt-2 leading-relaxed">
                Join the Slyth drop newsletter list to unlock a 10% discount on your first order.
              </p>
            </div>

            <form onSubmit={handleSubscribe} className="space-y-3">
              <div className="relative flex items-center rounded-full border border-white/10 bg-black/45 px-4 py-1">
                <Mail className="h-4.5 w-4.5 text-zinc-400 shrink-0 mr-2" />
                <input
                  type="email"
                  required
                  value={emailVal}
                  onChange={(e) => setEmailVal(e.target.value)}
                  placeholder="Enter email address"
                  className="flex-1 bg-transparent py-2.5 text-xs sm:text-sm text-white outline-none placeholder:text-zinc-400"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-red-600 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)]"
              >
                Access Coupon
              </button>
            </form>

            <button
              type="button"
              onClick={handleClose}
              className="text-label uppercase tracking-widest text-zinc-300 hover:text-white font-semibold block mx-auto pt-2 min-h-[44px]"
            >
              No thanks, I will pay full price
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
