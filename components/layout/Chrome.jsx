'use client';

import React from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SearchOverlay from '@/components/SearchOverlay';
import SlideCartDrawer from '@/components/SlideCartDrawer';
import CookieBanner from '@/components/CookieBanner';
import { SiteProvider } from '@/components/providers/SiteProvider';

/**
 * The persistent shell: navbar, footer, and overlays.
 * Includes initial page load and route navigation loader.
 */
export default function Chrome({ children, banner, categories, shipping }) {
  return (
    <SiteProvider shipping={shipping}>
    <div className="min-h-screen bg-canvas text-zinc-100 selection:bg-red-500 selection:text-white overflow-x-hidden max-w-full">
      <Navbar banner={banner} categories={categories} />

      {/* pt-32 clears the fixed navbar. */}
      <main id="main" className="min-h-[70vh] pb-8 pt-32 overflow-x-hidden max-w-full">
        {children}
      </main>

      <Footer categories={categories} />

      <SearchOverlay />
      <SlideCartDrawer />
      <CookieBanner />
    </div>
    </SiteProvider>
  );
}
