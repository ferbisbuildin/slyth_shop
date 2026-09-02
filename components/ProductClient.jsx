'use client';

import { useRouter } from 'next/navigation';

import ProductView from './ProductView';
import { useCart, useUI, useWishlist } from './providers';

/**
 * Adapts context to ProductView's existing prop interface. See ShopClient for
 * why this translation layer exists rather than a direct rewrite.
 */
export default function ProductClient({ product, allProducts }) {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();
  const ui = useUI();

  const handleAddToCart = (item) => {
    cart.addItem(item);
    ui.openCartDrawer();
  };

  return (
    <ProductView
      productId={product.id}
      products={allProducts}
      onAddToCart={handleAddToCart}
      wishlistIds={wishlist.ids}
      onToggleWishlist={wishlist.toggle}
      onOpenAiSize={() => ui.setAiSizeOpen(true)}
      onOpenComparison={() => ui.setComparisonOpen(true)}
      onOpenProduct={(slug) => router.push(`/product/${slug}`)}
    />
  );
}
