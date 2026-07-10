'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';

import { pageToPath } from '@/lib/navigate';

import WishlistView from './WishlistView';
import { useCart, useWishlist } from './providers';

export default function WishlistClient({ allProducts }) {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();

  const wishlistProducts = useMemo(
    () => allProducts.filter((p) => wishlist.has(p.id)),
    [allProducts, wishlist],
  );

  return (
    <WishlistView
      wishlistProducts={wishlistProducts}
      onAddToCart={cart.addItem}
      onRemoveFromWishlist={wishlist.remove}
      onNavigate={(page, params) => router.push(pageToPath(page, params))}
      onOpenProduct={(slug) => router.push(`/product/${slug}`)}
    />
  );
}
