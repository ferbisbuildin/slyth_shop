'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SearchOverlay from '@/components/SearchOverlay';
import SlideCartDrawer from '@/components/SlideCartDrawer';
import CookieBanner from '@/components/CookieBanner';
import NewsletterPopup from '@/components/NewsletterPopup';
import SnakeSkullLoader from '@/components/ui/SnakeSkullLoader';

/**
 * The persistent shell: navbar, footer, and overlays.
 * Includes initial page load and route navigation loader.
 */
export default function Chrome({ children }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const isFirstRender = useRef(true);

  // Initial site load preloader
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(false);
      isFirstRender.current = false;
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // Route change loader
  useEffect(() => {
    if (isFirstRender.current) return;

    setLoading(true);
    const timer = setTimeout(() => {
      setLoading(false);
    }, 750);

    return () => clearTimeout(timer);
  }, [pathname, searchParams]);

  // Intercept click on internal links to show loading screen immediately on click
  useEffect(() => {
    const handleAnchorClick = (e) => {
      const target = e.target.closest('a');
      if (target && target.href) {
        try {
          const url = new URL(target.href, window.location.origin);
          if (
            url.origin === window.location.origin &&
            (url.pathname !== window.location.pathname || url.search !== window.location.search)
          ) {
            setLoading(true);
          }
        } catch {
          // ignore invalid URLs
        }
      }
    };

    document.addEventListener('click', handleAnchorClick);
    return () => document.removeEventListener('click', handleAnchorClick);
  }, []);

  return (
    <div className="min-h-screen bg-canvas text-zinc-100 selection:bg-red-500 selection:text-white">
      {loading && <SnakeSkullLoader fullScreen={true} />}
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
