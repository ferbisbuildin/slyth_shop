'use client';

import { CartProvider } from './CartProvider';
import { UIProvider } from './UIProvider';
import { WishlistProvider } from './WishlistProvider';

/**
 * One client boundary for all global state, mounted in the root layout.
 *
 * Everything below this is a client component. Keep it shallow: pages that
 * fetch from the database stay Server Components and receive their data as
 * props, so the catalog still renders on the server for SEO.
 */
export default function Providers({ children }) {
  return (
    <UIProvider>
      <WishlistProvider>
        <CartProvider>{children}</CartProvider>
      </WishlistProvider>
    </UIProvider>
  );
}

export { useCart } from './CartProvider';
export { useUI } from './UIProvider';
export { useWishlist } from './WishlistProvider';
