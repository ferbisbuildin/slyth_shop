'use client';
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Heart, Star, ExternalLink, Truck, ShieldCheck, ChevronDown, ShoppingBag, Eye, Sparkles, Scale } from 'lucide-react';
import ProductCard from './ProductCard'; // In case we need it, but let's draw inline list or use ProductCard if imported
import { formatPrice } from '@/utils/format';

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
  const product = useMemo(() => {
    return products.find((p) => p.id === productId) || products[0];
  }, [products, productId]);

  const [activeThumb, setActiveThumb] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState(product.color);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  // Review states
  const [reviews, setReviews] = useState([
    { author: 'DEVIN M.', rating: 5, comment: 'Insanely thick fabric. The fit is perfect.', date: '2 days ago' },
    { author: 'KUNAL S.', rating: 5, comment: 'Exactly the vintage heavy drop I wanted.', date: '1 week ago' },
  ]);
  const [newReviewAuthor, setNewReviewAuthor] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewText, setNewReviewText] = useState('');
  const [submittedReview, setSubmittedReview] = useState(false);

  const images = [product.image, product.image, product.image]; // Mock thumbnails

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddToCart = () => {
    if (!selectedSize) {
      alert('Please select a size first!');
      return;
    }
    // Resolve the chosen size to its variant. The order API needs the
    // variantId to price and decrement the right row; a cart line without one
    // cannot be checked out.
    const variant = (product.variants ?? []).find((v) => v.size === selectedSize);
    const cartItem = {
      ...product,
      variantId: variant?.id ?? null,
      sku: variant?.sku ?? null,
      selectedSize,
      selectedColor,
      qty,
    };
    onAddToCart(cartItem);
  };

  const handleReviewSubmit = (e) => {
    e.preventDefault();
    if (!newReviewAuthor || !newReviewText) return;
    const newRev = {
      author: newReviewAuthor.toUpperCase(),
      rating: newReviewRating,
      comment: newReviewText,
      date: 'Just now',
    };
    setReviews((prev) => [newRev, ...prev]);
    setNewReviewAuthor('');
    setNewReviewText('');
    setSubmittedReview(true);
    setTimeout(() => setSubmittedReview(false), 4000);
  };

  const related = useMemo(() => {
    return products.filter((p) => p.id !== product.id && p.category === product.category).slice(0, 4);
  }, [products, product]);

  const recent = useMemo(() => {
    return products.filter((p) => p.id !== product.id).slice(0, 3);
  }, [products, product]);

  // Delivery estimation calculations
  const deliveryDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
  }, []);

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
        {/* Left Gallery Panel */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-modal border border-white/8 bg-black aspect-[4/5] flex items-center justify-center group">
            {/* Main view with hover zoom simulation */}
            <img
              src={images[activeThumb]}
              alt={product.name}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 object-center"
            />
            {/* Interactive Badge Panel */}
            <div className="absolute top-4 left-4 flex gap-2">
              <span className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-micro uppercase tracking-widest text-red-400">
                {product.badge}
              </span>
            </div>

            {/* 3D and VR features removed per user request */}
          </div>

          {/* Thumbnails */}
          <div className="grid grid-cols-3 gap-4">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveThumb(idx)}
                className={`overflow-hidden rounded-2xl border aspect-[4/5] transition ${
                  activeThumb === idx ? 'border-red-500/40 bg-red-500/10' : 'border-white/8 hover:border-white/10'
                }`}
              >
                <img src={img} alt="thumbnail" className="h-full w-full object-cover object-center" />
              </button>
            ))}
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

          {/* Color Selector */}
          <div>
            <span className="mb-2 block text-label uppercase tracking-widest text-zinc-500 font-semibold">
              Select Color
            </span>
            <div className="flex gap-2">
              {['Black', 'Charcoal', 'Stone', 'Olive'].map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setSelectedColor(col)}
                  className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-wider transition ${
                    selectedColor === col
                      ? 'border-red-500/40 bg-red-500/10 text-white'
                      : 'border-white/10 bg-white/3 text-zinc-400 hover:border-white/10'
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector with AI Size / Guide */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-label uppercase tracking-widest text-zinc-500 font-semibold">Select Size</span>
              <div className="flex gap-3">
                <button type="button" onClick={onOpenAiSize} className="text-label tracking-wider text-red-400 hover:text-white uppercase font-bold flex items-center gap-1">
                  <Scale className="h-3 w-3" /> Size Advisor
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`rounded-xl border h-11 min-w-[44px] px-3 font-semibold text-xs tracking-wider transition ${
                    selectedSize === s
                      ? 'border-red-500 bg-red-500/10 text-white shadow-[0_0_10px_rgba(239,68,68,0.2)]'
                      : 'border-white/10 bg-white/3 text-zinc-400 hover:border-white/10 hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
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
                onClick={() => setQty((q) => q + 1)}
                className="text-zinc-400 hover:text-white font-bold p-1 text-sm"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={handleAddToCart}
              className="flex-1 rounded-full bg-red-600 h-14 text-xs font-semibold uppercase tracking-[0.3em] text-white transition hover:bg-red-500 hover:shadow-[0_0_20px_rgba(239,68,68,0.3)] flex items-center justify-center gap-2"
            >
              <ShoppingBag className="h-4.5 w-4.5" /> Add to Cart
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="rounded-full border border-white/10 bg-white/3 h-14 px-5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:border-white/10 flex items-center justify-center gap-2"
            >
              {copied ? 'Copied' : <><ExternalLink className="h-4 w-4 text-zinc-400" /> Share</>}
            </button>
          </div>

          {/* Shipping & Support badges */}
          <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-white/5">
            <div className="flex gap-3 items-center">
              <Truck className="h-5 w-5 text-red-400 shrink-0" />
              <div className="text-xs text-zinc-400 leading-snug">
                <span>Free delivery over {formatPrice(400000)}</span>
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
              { title: 'Shipping & Returns', copy: `Free shipping on orders above ${formatPrice(400000)}. Flat rate ${formatPrice(14900)} shipping fee for orders below. Hassle-free exchanges.` },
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

      {/* Reviews, Ratings, and Q&A Section */}
      <div className="mt-12 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        {/* Reviews Lists */}
        <div className="rounded-modal border border-white/8 bg-white/3 p-6">
          <h3 className="font-cinzel text-sm uppercase tracking-[0.3em] text-white font-bold mb-4">Verified Customer Reviews</h3>
          <div className="space-y-4">
            {reviews.map((rev, idx) => (
              <div key={idx} className="border-b border-white/5 pb-4 last:border-b-0 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{rev.author}</span>
                    <div className="flex gap-0.5 text-red-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-3 w-3 fill-current" />
                      ))}
                    </div>
                  </div>
                  <span className="text-label text-zinc-500">{rev.date}</span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed">{rev.comment}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Review Form */}
        <div className="rounded-modal border border-white/8 bg-white/3 p-6 space-y-4">
          <h3 className="font-cinzel text-sm uppercase tracking-[0.3em] text-white font-bold">Write a review</h3>
          {submittedReview ? (
            <div className="rounded-2xl border border-green-500/25 bg-green-500/10 px-4 py-3 text-xs text-green-200">
              Review submitted successfully! Thank you for sharing your experience.
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <div>
                <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Your Name</label>
                <input
                  type="text"
                  required
                  value={newReviewAuthor}
                  onChange={(e) => setNewReviewAuthor(e.target.value)}
                  placeholder="e.g. MARCUS A."
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-red-500/40"
                />
              </div>
              <div>
                <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Rating</label>
                <select
                  value={newReviewRating}
                  onChange={(e) => setNewReviewRating(parseInt(e.target.value))}
                  className="rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="5" className="bg-zinc-950">5 Stars (Excellent)</option>
                  <option value="4" className="bg-zinc-950">4 Stars (Good)</option>
                  <option value="3" className="bg-zinc-950">3 Stars (Average)</option>
                  <option value="2" className="bg-zinc-950">2 Stars (Poor)</option>
                  <option value="1" className="bg-zinc-950">1 Star (Terrible)</option>
                </select>
              </div>
              <div>
                <label className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Your Review</label>
                <textarea
                  rows={4}
                  required
                  value={newReviewText}
                  onChange={(e) => setNewReviewText(e.target.value)}
                  placeholder="Tell us about the fabric weight, sizing fit, and overall quality..."
                  className="w-full rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-red-500/40"
                />
              </div>
              <button
                type="submit"
                className="rounded-full bg-red-600 px-5 py-2.5 text-label font-semibold uppercase tracking-wider text-white hover:bg-red-500"
              >
                Submit Review
              </button>
            </form>
          )}
        </div>
      </div>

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
