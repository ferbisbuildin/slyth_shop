'use client';

import Link from 'next/link';
import React from 'react';
import { ArrowUp, Sparkles, Phone, Mail } from 'lucide-react';
import { useSite } from '@/components/providers/SiteProvider';
import { phoneDigits } from '@/lib/site-content';
const logoImg = '/images/logo.webp';

/** 'Shipping Policy' -> 'shipping-policy'. Mirrors app/pages/[slug]. */
const slugify = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Footer({ categories = [] }) {
  const { content } = useSite();
  const activeCategories = Array.isArray(categories) && categories.length > 0
    ? categories
    : (Array.isArray(categories) ? categories : ['Tees', 'Hoodies', 'Jackets', 'Oversized']);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
              {content.footerTagline}
            </p>

            <div className="pt-2 flex flex-col gap-2 text-xs text-zinc-400">
              <a
                href={`mailto:${content.contactEmail}`}
                className="hover:text-white transition flex items-center gap-2 focus-ring rounded"
              >
                <Mail className="h-4 w-4 text-red-500 shrink-0" aria-hidden="true" />
                <span>{content.contactEmail}</span>
              </a>
              <a
                href={`tel:+${phoneDigits(content.contactPhone)}`}
                className="hover:text-white transition flex items-center gap-2 focus-ring rounded"
              >
                <Phone className="h-4 w-4 text-red-500 shrink-0" aria-hidden="true" />
                <span>{content.contactPhone}</span>
              </a>
            </div>
          </div>

          {/* Column: Shop navigation */}
          <div>
            <h4 className="font-cinzel text-xs text-white tracking-widest uppercase mb-6 font-bold">
              Shop Categories
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm text-zinc-400">
              {activeCategories.slice(0, 6).map((item) => (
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
        <div className="border-t border-white/5 pt-10 flex flex-col sm:flex-row items-center justify-between text-zinc-400 text-xs">
          <p>© {new Date().getFullYear()} SLYTH. All rights reserved.</p>
          <p className="mt-4 sm:mt-0 flex items-center gap-1">
            Forged for the <span className="text-red-500 font-semibold uppercase tracking-widest flex items-center gap-1.5"><Sparkles className="h-3.5 w-3.5 inline animate-pulse" /> UNUSUALS</span>.
          </p>
        </div>

      </div>
    </footer>
  );
}
