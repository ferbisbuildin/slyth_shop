'use client';

import Link from 'next/link';
import React, { useState } from 'react';
import { ArrowUp, Sparkles, Check } from 'lucide-react';
const logoImg = '/images/logo png.png';

/** 'Shipping Policy' -> 'shipping-policy'. Mirrors app/pages/[slug]. */
const slugify = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Footer() {
  const [emailVal, setEmailVal] = useState('');
  const [success, setSuccess] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!emailVal) return;
    setSuccess(true);
    setEmailVal('');
    setTimeout(() => setSuccess(false), 5000);
  };

  return (
    <footer className="bg-[#050507] border-t border-white/8 pt-20 pb-24 xl:pb-12 text-left relative overflow-hidden font-sans">
      
      {/* Scroll to top button */}
      <button
        onClick={scrollToTop}
        type="button"
        aria-label="Scroll to top of page"
        className="absolute top-8 right-8 min-h-[44px] min-w-[44px] p-3 rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-white hover:border-red-500 transition-all duration-300 shadow-md group flex items-center justify-center focus-ring"
      >
        <ArrowUp className="w-4.5 h-4.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
      </button>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Main Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
          
          {/* Logo & About Column */}
          <div className="col-span-1 lg:col-span-2 space-y-6">
            <Link href="/" className="focus-ring group flex items-center gap-2 rounded-full" aria-label="Slyth home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoImg}
                alt="Slyth"
                className="h-10 w-auto object-contain drop-shadow-[0_0_8px_rgba(239,68,68,0.5)] transition-transform group-hover:scale-105 motion-reduce:transition-none"
              />
            </Link>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-sm">
              Slyth is forged for the unusuals. For the lifters, the riders, and the rebels who work in the shadows, let actions speak, and leave a legacy that stands eternal.
            </p>

            {/* Newsletter form inside Footer */}
            <div className="space-y-3">
              <span className="block text-label uppercase tracking-widest text-zinc-400 font-semibold">Join Drop List</span>
              {success ? (
                <div className="rounded-xl border border-green-500/20 bg-green-500/10 px-4 py-2.5 text-label text-green-200 flex items-center gap-1.5 max-w-xs">
                  <Check className="h-3.5 w-3.5" />
                  <span>Success! Verification sent.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="flex gap-2 max-w-xs">
                  <input
                    type="email"
                    value={emailVal}
                    onChange={(e) => setEmailVal(e.target.value)}
                    placeholder="Enter email..."
                    required
                    className="flex-1 rounded-full border border-white/10 bg-black/45 px-4 py-2 text-xs text-white outline-none focus:border-red-500/40"
                  />
                  <button
                    type="submit"
                    className="rounded-full bg-white px-4 py-2 text-label font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
                  >
                    Join
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Column: Shop navigation */}
          <div>
            <h4 className="font-cinzel text-xs text-white tracking-widest uppercase mb-6 font-bold">
              Shop Categories
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-400">
              {['Tees', 'Hoodies', 'Oversized', 'Accessories'].map((item) => (
                <li key={item}>
                  <Link
                    href={`/shop?category=${encodeURIComponent(item)}`}
                    className="focus-ring rounded transition duration-300 hover:text-white motion-reduce:transition-none"
                  >
                    {item} Catalog
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column: Company desk */}
          <div>
            <h4 className="font-cinzel text-xs text-white tracking-widest uppercase mb-6 font-bold">
              Company & Support
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-400">
              {[
                { label: 'About us', href: '/pages/about-us' },
                { label: 'FAQs', href: '/pages/faqs' },
                { label: 'Size Guide', href: '/pages/size-guide' },
                { label: 'Track Order', href: '/track' },
                { label: 'Support Desk', href: '/support' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    className="focus-ring rounded transition duration-300 hover:text-white motion-reduce:transition-none"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column: Legals & Policies */}
          <div>
            <h4 className="font-cinzel text-xs text-white tracking-widest uppercase mb-6 font-bold">
              Legals & Help
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-400">
              {['Shipping Policy', 'Refund Policy', 'Privacy Policy', 'Terms of Service', 'Care Instructions'].map((item) => (
                <li key={item}>
                  <Link
                    href={`/pages/${slugify(item)}`}
                    className="focus-ring rounded transition duration-300 hover:text-white motion-reduce:transition-none"
                  >
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

        </div>

        {/* Bottom copyright details */}
        <div className="border-t border-white/5 pt-10 flex flex-col sm:flex-row items-center justify-between text-zinc-500 text-xs">
          <p>© {new Date().getFullYear()} SLYTH. All rights reserved.</p>
          <p className="mt-4 sm:mt-0 flex items-center gap-1">
            Forged for the <span className="text-red-500 font-semibold uppercase tracking-widest flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 inline animate-pulse" /> UNUSUALS</span>.
          </p>
        </div>

      </div>
    </footer>
  );
}
