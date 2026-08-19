'use client';
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Heart, Star, ExternalLink, Truck, ShieldCheck, ChevronDown, ShoppingBag, Eye, Sparkles, Scale } from 'lucide-react';
import { formatPrice } from '@/utils/format';
import { FREE_SHIPPING_THRESHOLD_PAISE, SHIPPING_FEE_PAISE } from '@/lib/shipping';

export default function ProductView({
  productId,
  products,
  onAddToCart,
  wishlistIds,
  onToggleWishlist,
  onOpenAiSize,
  onOpenComparison,
  onOpenProduct,
}) {
  // No `|| products[0]` fallback: rendering a different product than the URL
  // asked for is worse than rendering nothing, and if `products` were empty the
  // fallback was `undefined` and the next line threw on `product.color`.
  const product = useMemo(() => {
    return products.find((p) => p.id === productId) ?? null;
  }, [products, productId]);

  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);
  const [addError, setAddError] = useState('');

  // The product's actual colour, from the catalog row. There used to be a
  // hardcoded ['Black','Charcoal','Stone','Olive'] selector that fed the cart
  // line's colour and lineId while never resolving a variant -- so a customer
  // could pick "Olive", see "Color: Olive" in their cart, and be shipped
  // whatever colour the product really is. Two colours of the same size also
  // produced two cart lines pointing at one variant.
  const selectedColor = product?.color ?? '';

  /** Stock for the chosen size, from the variant rows. */
  const variantBySize = useMemo(() => {
    const map = new Map();
    for (const v of product?.variants ?? []) map.set(v.size, v);
    return map;
  }, [product]);

  const selectedVariant = selectedSize ? variantBySize.get(selectedSize) : null;
  const soldOut = product ? (product.variants ?? []).every((v) => v.stockQty <= 0) : false;

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddToCart = () => {
    // Inline error, not alert(): on mobile the sticky add-to-cart bar is
    // visible while the size selector is scrolled far off-screen, so a native
    // dialog referenced a control the customer could not see.
    if (!selectedSize) {
      setAddError('Choose a size first.');
      return;
    }

    // Stock was only checked at checkout, so a customer could add a sold-out
    // size, fill in the whole checkout form, and only then be told "Only 0
    // left" -- which the failure screen then reported as a declined card.
    const variant = variantBySize.get(selectedSize);
    if (!variant || variant.stockQty <= 0) {
      setAddError(`Size ${selectedSize} is sold out.`);
      return;
    }
    if (variant.stockQty < qty) {
      setAddError(`Only ${variant.stockQty} left in size ${selectedSize}.`);
      return;
    }
    setAddError('');

    // The order API needs the variantId to price and decrement the right row;
    // a cart line without one cannot be checked out.
    onAddToCart({
      ...product,
      variantId: variant.id,
      sku: variant.sku ?? null,
      selectedSize,
      selectedColor,
      qty,
    });
  };

  const related = useMemo(() => {
    if (!product) return [];
    return products.filter((p) => p.id !== product.id && p.category === product.category).slice(0, 4);
  }, [products, product]);

  const recent = useMemo(() => {
    if (!product) return [];
    return products.filter((p) => p.id !== product.id).slice(0, 3);
  }, [products, product]);

  // Delivery estimation calculations
  const deliveryDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
  }, []);

  // The route calls notFound() for an unknown slug, so this is a guard against
  // an empty catalog rather than a normal path. Previously the component fell
  // back to products[0] and, when there was no [0], threw on product.color.
  if (!product) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-gothic text-2xl uppercase tracking-wider text-white">Product unavailable</h1>
        <p className="mt-3 text-sm text-zinc-400">
          We could not load this product. Please try again shortly.
        </p>
        <Link
          href="/shop"
          className="mt-8 inline-block rounded-full bg-red-600 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
        >
          Back to Shop
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Dynamic Navigation Help */}
      <div className="mb-6 flex gap-2 text-xs text-zinc-500 uppercase tracking-widest">
        {/* Was `onOpenProduct(1)`: a breadcrumb labelled "Shop" that opened
            product #1. It belongs on the catalog. */}
        <Link href="/shop" className="focus-ring rounded hover:text-white">
          Shop
        </Link>
        <span>/</span>
        <span className="text-zinc-300">{product.category}</span>
        <span>/</span>
        <span className="text-white">{product.name}</span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Left Gallery Panel.

            The thumbnail strip was `[product.image, product.image,
            product.image]` -- the same photo three times, so clicking a
            thumbnail appeared broken. The catalog stores one image per
            product, so one image is shown. Restore the strip when products
            carry a real image array. */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-modal border border-white/8 bg-black aspect-[4/5] flex items-center justify-center group">
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 object-center"
            />
            {product.badge && (
              <div className="absolute top-4 left-4 flex gap-2">
                <span className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-micro uppercase tracking-widest text-red-400">
                  {product.badge}
                </span>
              </div>
            )}
            {soldOut && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                <span className="rounded-full border border-white/20 px-5 py-2 text-xs font-bold uppercase tracking-[0.3em] text-white">
                  Sold Out
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Info Details Panel */}
        <div className="space-y-6 rounded-modal border border-white/8 bg-white/3 p-6 sm:p-8">
          <div>
            <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block">
              {product.collection}
            </span>
            <div className="flex justify-between items-start gap-4 mt-2">
              <h1 className="font-gothic text-3xl md:text-4xl text-white uppercase tracking-wide leading-none">
                {product.name}
              </h1>
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition ${
                  wishlistIds.includes(product.id)
                    ? 'border-red-500/40 bg-red-500/10 text-red-400'
                    : 'border-white/10 bg-white/5 text-zinc-400 hover:border-red-500/40'
                }`}
              >
                <Heart className={`h-4.5 w-4.5 ${wishlistIds.includes(product.id) ? 'fill-current' : ''}`} />
              </button>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-red-400 mt-2">
              <Star className="h-4.5 w-4.5 fill-current" />
              <span>{product.rating} / 5.0</span>
              <span className="text-zinc-500 ml-1">· {product.stock}</span>
            </div>
          </div>

          {/* Pricing Row. compareAtPaise is null for a product with no sale
              price -- rendering it through formatPrice would throw (assertPaise
              rejects null) and crash the whole page, so the strike-through and
              "Save %" only appear when there is a genuine compare-at above the
              price. */}
          <div className="flex items-baseline gap-4 border-t border-white/5 pt-4">
            <span className="text-3xl font-bold text-white">{formatPrice(product.pricePaise)}</span>
            {product.compareAtPaise > product.pricePaise && (
              <>
                <span className="text-sm text-zinc-400 line-through">
                  {formatPrice(product.compareAtPaise)}
                </span>
                <span className="rounded-full border border-red-500/40 bg-red-500/10 px-2.5 py-0.5 text-micro uppercase tracking-widest text-red-400">
                  Save {Math.round(((product.compareAtPaise - product.pricePaise) / product.compareAtPaise) * 100)}%
                </span>
              </>
            )}
          </div>

          {/* Colour, displayed rather than chosen.

              This was a hardcoded four-option selector unrelated to the
              catalog: picking "Olive" set the cart line's colour and its
              lineId, but never resolved a different variant, so the customer
              was shipped the product's real colour regardless -- and adding
              two "colours" of one size created two lines pointing at the same
              variant. A product row carries exactly one colour. */}
          {product.color && (
            <div>
              <span className="mb-2 block text-label uppercase tracking-widest text-zinc-400 font-semibold">
                Colour
              </span>
              <span className="inline-block rounded-full border border-white/10 bg-white/3 px-4 py-1.5 text-xs uppercase tracking-wider text-zinc-300">
                {product.color}
              </span>
            </div>
          )}

          {/* Size Selector with AI Size / Guide */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-label uppercase tracking-widest text-zinc-500 font-semibold">Select Size</span>
              <div className="flex gap-3">
                <button type="button" onClick={onOpenAiSize} className="text-label tracking-wider text-red-400 hover:text-white uppercase font-bold flex items-center gap-1">
                  <Scale className="h-3 w-3" aria-hidden="true" /> Size Advisor
                </button>
                {/* onOpenComparison was passed by ProductClient and destructured
                    here, but no element ever called it -- the comparison modal
                    was unreachable from the product page. */}
                {onOpenComparison && (
                  <button
                    type="button"
                    onClick={onOpenComparison}
                    className="text-label tracking-wider text-zinc-400 hover:text-white uppercase font-bold flex items-center gap-1"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" /> Compare
                  </button>
                )}
              </div>
            </div>
            {/* Sold-out sizes are disabled here rather than being rejected at
                checkout. A customer could previously add a size with zero
                stock, complete the whole form, and only then hit "Only 0 left"
                -- which the failure screen reported as a declined card. */}
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => {
                const variant = variantBySize.get(s);
                const outOfStock = !variant || variant.stockQty <= 0;
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={outOfStock}
                    aria-label={outOfStock ? `Size ${s}, sold out` : `Size ${s}`}
                    onClick={() => {
                      setSelectedSize(s);
                      setAddError('');
                    }}
                    className={`relative rounded-xl border h-11 min-w-[44px] px-3 font-semibold text-xs tracking-wider transition ${
                      outOfStock
                        ? 'border-white/5 bg-white/3 text-zinc-700 cursor-not-allowed line-through'
                        : selectedSize === s
                          ? 'border-red-500 bg-red-500/10 text-white shadow-[0_0_10px_rgba(239,68,68,0.2)]'
                          : 'border-white/10 bg-white/3 text-zinc-400 hover:border-white/10 hover:text-white'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>

            {/* Scarcity, from the real stock count rather than a static label. */}
            {selectedVariant && selectedVariant.stockQty > 0 && selectedVariant.stockQty <= 5 && (
              <p className="mt-2 text-label font-semibold text-amber-400">
                Only {selectedVariant.stockQty} left in size {selectedSize}.
              </p>
            )}
          </div>

          {/* Quantity and Action CTAs */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <div className="flex items-center justify-between rounded-full border border-white/10 bg-black/45 h-14 px-4 w-full sm:w-32 shrink-0">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="text-zinc-400 hover:text-white font-bold p-1 text-sm"
              >
                -
              </button>
              <span className="text-sm font-semibold text-white">{qty}</span>
              <button
                type="button"
                // Capped at 20 to match the per-line limit the order endpoint
                // enforces, and at the variant's stock when a size is chosen.
                onClick={() =>
                  setQty((q) => Math.min(q + 1, selectedVariant ? Math.min(selectedVariant.stockQty, 20) : 20))
                }
                className="text-zinc-400 hover:text-white font-bold p-1 text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                disabled={selectedVariant ? qty >= Math.min(selectedVariant.stockQty, 20) : qty >= 20}
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={soldOut}
              className="flex-1 rounded-full bg-red-600 h-14 text-xs font-semibold uppercase tracking-[0.3em] text-white transition hover:bg-red-500 hover:shadow-[0_0_20px_rgba(239,68,68,0.3)] flex items-center justify-center gap-2 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 disabled:shadow-none"
            >
              <ShoppingBag className="h-4.5 w-4.5" /> {soldOut ? 'Sold Out' : 'Add to Cart'}
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="rounded-full border border-white/10 bg-white/3 h-14 px-5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:border-white/10 flex items-center justify-center gap-2"
            >
              {copied ? 'Copied' : <><ExternalLink className="h-4 w-4 text-zinc-400" /> Share</>}
            </button>
          </div>

          {/* Replaces the alert() that fired when no size was chosen. */}
          {addError && (
            <p role="alert" className="text-xs font-semibold text-red-400">
              {addError}
            </p>
          )}

          {/* Shipping & Support badges */}
          <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-white/5">
            <div className="flex gap-3 items-center">
              <Truck className="h-5 w-5 text-red-400 shrink-0" />
              <div className="text-xs text-zinc-400 leading-snug">
                <span>Free delivery over {formatPrice(FREE_SHIPPING_THRESHOLD_PAISE)}</span>
                <span className="block text-label text-zinc-500 mt-0.5">Arriving by <strong className="text-zinc-300">{deliveryDate}</strong></span>
              </div>
            </div>
            <div className="flex gap-3 items-center">
              <ShieldCheck className="h-5 w-5 text-red-400 shrink-0" />
              <div className="text-xs text-zinc-400 leading-snug">
                <span>Safe checkout guarantee</span>
                <span className="block text-label text-zinc-500 mt-0.5">Returns within 7 days allowed</span>
              </div>
            </div>
          </div>

          {/* Accordion Tabs */}
          <div className="space-y-3 pt-2">
            {[
              { title: 'Product Details', copy: product.description },
              { title: 'Fabric specifications', copy: 'Constructed from combed heavyweight cotton. Pre-shrunk loops, double stitched neck ribbing. Ideal for training or street styling.' },
              { title: 'Shipping & Returns', copy: `Free shipping on orders above ${formatPrice(FREE_SHIPPING_THRESHOLD_PAISE)}. Flat rate ${formatPrice(SHIPPING_FEE_PAISE)} shipping fee for orders below. Hassle-free exchanges.` },
            ].map((sec) => (
              <details key={sec.title} className="group rounded-2xl border border-white/8 bg-black/45 p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-semibold uppercase tracking-wider text-white">
                  {sec.title}
                  <ChevronDown className="h-4 w-4 text-zinc-500 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-xs leading-relaxed text-zinc-400">{sec.copy}</p>
              </details>
            ))}
          </div>
        </div>
      </div>

      {/* The review section was removed, not rebuilt.

          It rendered two invented testimonials ("DEVIN M.", "KUNAL S.") under
          the heading "Verified Customer Reviews", and its submit form pushed
          into component state and told the customer "Review submitted
          successfully!" while persisting nothing -- the review vanished on
          refresh. Fabricated reviews presented as verified are a
          consumer-protection problem, not merely dead code.

          Restoring this needs a reviews table, a write path tied to a
          verified purchase, and moderation. Until then the page shows no
          reviews rather than false ones. */}

      {/* Recently Viewed Panel */}
      <div className="mt-12 rounded-modal border border-white/8 bg-white/3 p-6">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">Browse history</span>
        <h3 className="text-xl font-bold text-white uppercase tracking-wider mb-4">Recently viewed items</h3>
        <div className="grid gap-4 grid-cols-2 md:grid-cols-3">
          {recent.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onOpenProduct(p.slug)}
              className="rounded-2xl border border-white/8 bg-black/45 p-3 text-left hover:border-red-500/40 transition flex gap-3 items-center"
            >
              <img src={p.image} alt={p.name} className="h-14 w-12 object-cover rounded-lg bg-black border border-white/5" />
              <div>
                <p className="text-xs font-semibold text-white uppercase tracking-wide truncate max-w-[120px]">{p.name}</p>
                <p className="text-label text-zinc-500 mt-0.5">{formatPrice(p.pricePaise)}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Related Products Grid */}
      {related.length > 0 && (
        <div className="mt-12">
          <div className="mb-6">
            <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">Recommendations</span>
            <h3 className="text-xl font-bold text-white uppercase tracking-wider">Related Products</h3>
          </div>
          <div className="grid gap-6 grid-cols-2 md:grid-cols-4">
            {related.map((p) => {
              const wishlisted = wishlistIds.includes(p.id);
              return (
                <div key={p.id} className="group relative overflow-hidden rounded-2xl border border-white/8 bg-white/3 hover:border-red-500/40 transition flex flex-col justify-between">
                  <button type="button" onClick={() => onOpenProduct(p.slug)} className="relative block w-full text-left">
                    <div className="relative aspect-[4/5] overflow-hidden">
                      <img src={p.image} alt={p.name} className="h-full w-full object-cover transition" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                        <p className="text-label font-bold text-white truncate max-w-[120px]">{p.name}</p>
                        <span className="text-label text-zinc-400">{formatPrice(p.pricePaise)}</span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Sticky Add to Cart Footer Bar */}
      <div className="fixed inset-x-0 bottom-0 z-35 border-t border-white/8 bg-black/80 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="flex-1">
            <span className="text-micro uppercase tracking-widest text-zinc-500 block">Selected Product</span>
            <span className="text-xs font-semibold text-white block truncate max-w-[140px]">{product.name}</span>
          </div>
          <button
            type="button"
            onClick={handleAddToCart}
            className="flex-1 rounded-full bg-red-600 py-3 text-xs font-semibold uppercase tracking-wider text-white text-center hover:bg-red-500"
          >
            Add To Cart
          </button>
        </div>
      </div>
    </section>
  );
}
