'use client';

import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SearchOverlay from '@/components/SearchOverlay';
import SlideCartDrawer from '@/components/SlideCartDrawer';
import CookieBanner from '@/components/CookieBanner';
import NewsletterPopup from '@/components/NewsletterPopup';

/**
 * The persistent shell: navbar, footer, and the overlays that must survive a
 * route change. Rendered once in the shared layout rather than by each page,
 * so navigating does not unmount and remount the cart drawer.
 *
 * This is the only client component in the layout tree. Pages below it stay
 * Server Components and render the catalog on the server.
 */
export default function Chrome({ children }) {
  return (
    <div className="min-h-screen bg-canvas text-zinc-100 selection:bg-red-500 selection:text-white">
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
