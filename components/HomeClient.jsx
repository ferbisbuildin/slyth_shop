'use client';

import { useRouter } from 'next/navigation';

import HomeView from './HomeView';
import { useCart, useUI, useWishlist } from './providers';

/** Adapts context to HomeView's prop interface. See ShopClient. */
export default function HomeClient({ products }) {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();
  const ui = useUI();

  return (
    <HomeView
      products={products}
      onNavigate={(path) => router.push(path)}
      onOpenProduct={(slug) => router.push(`/product/${slug}`)}
      onAddToCart={cart.addItem}
      wishlistIds={wishlist.ids}
      onToggleWishlist={wishlist.toggle}
      onOpenBundleBuilder={() => ui.setBundleBuilderOpen(true)}
    />
  );
}
