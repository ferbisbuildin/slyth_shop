'use client';

import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SearchOverlay from '@/components/SearchOverlay';
import SlideCartDrawer from '@/components/SlideCartDrawer';
import CookieBanner from '@/components/CookieBanner';
import NewsletterPopup from '@/components/NewsletterPopup';
import SnakeSkullLoader from '@/components/ui/SnakeSkullLoader';

/**
 * The persistent shell: navbar, footer, and the overlays that must survive a
 * route change. Rendered once in the shared layout rather than by each page.
 */
export default function Chrome({ children }) {
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    // Show smooth initial brand preloader on initial visit / refresh
    const timer = setTimeout(() => {
      setInitialLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-zinc-100 selection:bg-red-500 selection:text-white">
      {initialLoading && <SnakeSkullLoader fullScreen={true} />}
      <Navbar />

      {/* pt-32 clears the fixed navbar. */}
      <main id="main" className="min-h-[70vh] pb-8 pt-32">
        {children}
      </main>

      <Footer />

      <SearchOverlay />
      <SlideCartDrawer />
      <CookieBanner />
      <NewsletterPopup />
    </div>
  );
}
