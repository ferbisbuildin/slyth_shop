'use client';
import React from 'react';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { formatPrice } from '@/utils/format';
import { getOptimizedCloudinaryUrl } from '@/lib/cloudinary-url';

export default function WishlistView({
  wishlistProducts,
  onAddToCart,
  onRemoveFromWishlist,
  onNavigate,
  onOpenProduct,
}) {
  const handleMoveToCart = (p) => {
    onAddToCart({ ...p, selectedSize: 'M', selectedColor: 'Black', qty: 1 });
    onRemoveFromWishlist(p.id);
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Favorites
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Your Wishlist</h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          View your saved drops, move items directly to the shopping cart, or clear items.
        </p>
      </div>

      {wishlistProducts.length === 0 ? (
        <div className="rounded-panel border border-dashed border-white/10 bg-white/3 p-12 text-center">
          <Heart className="mx-auto h-12 w-12 text-zinc-500 animate-pulse" />
          <h3 className="text-xl font-semibold text-white uppercase tracking-wider mt-4">Your wishlist is empty</h3>
          <p className="mt-2 text-xs text-zinc-500 max-w-sm mx-auto">
            Save items from the shop or product detail pages to build your favorites list.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('shop')}
            className="mt-6 rounded-full bg-red-600 px-6 py-3 text-xs font-semibold uppercase tracking-[0.3em] text-white hover:bg-red-500"
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 animate-fade-in">
          {wishlistProducts.map((p) => (
            <div key={p.id} className="group relative overflow-hidden rounded-modal border border-white/8 bg-white/3 hover:border-red-500/40 transition hover:-translate-y-1 duration-300 flex flex-col justify-between shadow-md">
              <button type="button" onClick={() => onOpenProduct(p.slug)} className="relative block w-full text-left">
                <div className="relative aspect-[4/5] overflow-hidden">
                  <img src={getOptimizedCloudinaryUrl(p.image, 'card')} alt={p.name} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-label uppercase tracking-[0.3em] text-zinc-400">{p.category}</p>
                      <h3 className="mt-0.5 text-sm sm:text-base font-semibold text-white">{p.name}</h3>
                    </div>
                    <div className="rounded-full bg-black/80 border border-white/10 px-2.5 py-1 text-xs text-white">
                      {formatPrice(p.pricePaise)}
                    </div>
                  </div>
                </div>
              </button>

              <div className="flex items-center justify-between gap-3 border-t border-white/8 px-4 py-3 bg-black/10">
                <button
                  type="button"
                  onClick={() => handleMoveToCart(p)}
                  className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-500"
                >
                  <ShoppingBag className="h-4 w-4" /> Move to Cart
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFromWishlist(p.id)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-400 hover:text-red-400 hover:border-red-500/40 transition"
                  title="Remove from Wishlist"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
