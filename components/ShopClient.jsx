'use client';

import { useRouter } from 'next/navigation';

import ShopView from './ShopView';
import { useCart, useWishlist, useUI } from './providers';

/**
 * Adapts the context-based providers to ShopView's existing prop interface.
 *
 * ShopView predates the routing split and still takes onAddToCart /
 * onOpenProduct callbacks. Rather than rewrite 389 lines in the same commit
 * that moves the routes, this translates at the boundary. The view is
 * converted to consume context directly in a follow-up.
 */
export default function ShopClient({
  products,
  availableCategories = [],
  initialCategory,
  initialCollection,
  initialSearch,
}) {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();
  const ui = useUI();

  const handleAddToCart = (item) => {
    cart.addItem(item);
    ui.openCartDrawer();
  };

  return (
    <ShopView
      products={products}
      availableCategories={availableCategories}
      onAddToCart={handleAddToCart}
      onOpenProduct={(slug) => router.push(`/product/${slug}`)}
      wishlistIds={wishlist.ids}
      onToggleWishlist={wishlist.toggle}
      initialFilters={{ category: initialCategory, collection: initialCollection, search: initialSearch }}
    />
  );
}
