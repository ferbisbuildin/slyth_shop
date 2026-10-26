'use client';
import React from 'react';
import Link from 'next/link';
import { Star, ShoppingBag } from 'lucide-react';
import { formatPrice } from '@/utils/format';
import { getOptimizedCloudinaryUrl } from '@/lib/cloudinary-url';

export default function ProductCard({
  product,
  onAddToCart,
  onOpenProduct,
  isWishlisted,
  onToggleWishlist,
}) {
  // Quick Add cannot ask for a size, so it takes the first in-stock variant.
  // Without a real variantId the line is dropped at checkout (CheckoutClient
  // filters variantId-less lines) and the customer's item silently vanishes
  // from the order. If nothing is in stock, open the product instead of adding
  // a phantom line.
  const handleQuickAdd = () => {
    const variants = product.variants ?? [];
    const variant = variants.find((v) => v.stockQty > 0) ?? variants[0];
    if (!variant) {
      if (onOpenProduct) onOpenProduct(product.slug);
      return;
    }
    onAddToCart({
      ...product,
      variantId: variant.id,
      sku: variant.sku,
      selectedSize: variant.size,
      selectedColor: product.color ?? 'Black',
      qty: 1,
    });
  };

  return (
    <article className="group overflow-hidden rounded-modal border border-white/8 bg-white/3 hover:border-red-500/40 transition hover:-translate-y-1 duration-300 flex flex-col justify-between shadow-md">
      <Link
        href={`/product/${product.slug}`}
        prefetch={true}
        className="relative block w-full text-left"
      >
        <div className="relative aspect-[4/5] overflow-hidden">
          <img
            src={getOptimizedCloudinaryUrl(product.image, 'card')}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105 object-center"
          />
          {product.images && product.images.length > 1 && (
            <img
              src={getOptimizedCloudinaryUrl(product.images[1], 'card')}
              alt={`${product.name} alternate view`}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500 opacity-0 group-hover:opacity-100 object-center pointer-events-none"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent pointer-events-none" />
          <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-micro uppercase tracking-widest text-red-400">
              {product.badge}
            </span>
            <span className="rounded-full border border-white/10 bg-black/80 px-3 py-1 text-micro uppercase tracking-widest text-zinc-300">
              {product.collection}
            </span>
          </div>
          <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-label uppercase tracking-[0.3em] text-zinc-400">{product.category}</p>
              <h3 className="mt-0.5 text-sm sm:text-base font-semibold text-white">{product.name}</h3>
            </div>
            <div className="rounded-full bg-black/80 border border-white/10 px-2.5 py-1 text-xs text-white">
              {formatPrice(product.pricePaise)}
            </div>
          </div>
        </div>
      </Link>

      <div className="flex items-center justify-between gap-3 border-t border-white/8 px-4 py-3 bg-black/10">
        <button
          type="button"
          onClick={handleQuickAdd}
          className="inline-flex items-center justify-center min-h-[44px] gap-2 rounded-full bg-red-600 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-500 focus-ring"
        >
          Quick Add
        </button>
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border transition focus-ring ${
            isWishlisted
              ? 'border-red-500/40 bg-red-500/10 text-red-400'
              : 'border-white/10 bg-white/5 text-zinc-300 hover:text-white hover:border-red-500/40'
          }`}
        >
          <Star className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
