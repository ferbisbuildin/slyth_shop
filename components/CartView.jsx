'use client';
import { useSite } from '@/components/providers/SiteProvider';
import React, { useState } from 'react';
import { ShoppingBag, Minus, Plus, Trash2, Gift, Info, Check, ShieldCheck } from 'lucide-react';
import { formatPrice } from '@/utils/format';
import {
  shippingPaise,
  taxPaise,
  giftWrapPaise,
  GIFT_WRAP_PAISE,
} from '@/lib/shipping';
import { discountPaise } from '@/lib/money';
import { getOptimizedCloudinaryUrl } from '@/lib/cloudinary-url';

/** Every money rule -- shipping, tax, gift wrap, discount -- comes from the
 *  same modules the server prices with, so the cart, the checkout, and the
 *  order cannot disagree. Nothing monetary is computed locally here. */

/** Mirrors the per-line cap in app/api/orders/route.js. Better to stop the
 *  customer at the + button than to reject the whole order at submit. */
const MAX_QTY_PER_LINE = 20;

export default function CartView({
  cartItems,
  hydrated = true,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
  appliedDiscount,
  onApplyCoupon,
  couponDropped = '',
  giftWrap,
  onGiftWrapChange,
  orderNote,
  onOrderNoteChange,
}) {
  const { shipping: shippingRates } = useSite();
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');

  const cartSubtotal = React.useMemo(() => {
    return cartItems.reduce((total, item) => total + item.pricePaise * item.qty, 0);
  }, [cartItems]);

  // The server's own discount function, not a re-implementation. The previous
  // `Math.round(subtotal * (value / 100))` built a float multiplier and rounded
  // the other way from the server's `Math.floor((subtotal * value) / 100)`,
  // so the total shown could sit a paisa under the total charged.
  const discountAmount = React.useMemo(() => {
    if (appliedDiscount.type === 'percent') {
      return discountPaise(cartSubtotal, { type: 'PERCENT', value: appliedDiscount.value });
    }
    if (appliedDiscount.type === 'flat') {
      return discountPaise(cartSubtotal, { type: 'FIXED', value: appliedDiscount.value });
    }
    return 0;
  }, [cartSubtotal, appliedDiscount]);

  const shipping = React.useMemo(
    () => shippingPaise(cartSubtotal - discountAmount, shippingRates),
    [cartSubtotal, discountAmount, shippingRates],
  );

  const giftWrapFee = giftWrapPaise(giftWrap);
  const taxes = taxPaise(cartSubtotal - discountAmount);
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + shipping + taxes + giftWrapFee);

  const handleApplyCouponSubmit = async (e) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    const code = couponCode.trim().toUpperCase();
    if (!code) return;

    // Validate against the real coupons table (same rules priceCart uses), so
    // the discount shown matches the discount charged. No hardcoded codes.
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotalPaise: cartSubtotal }),
      });
      const data = await res.json();
      if (!data.valid) {
        setCouponError(data.error ?? 'That coupon is not valid.');
        return;
      }
      onApplyCoupon({ code: data.code, type: data.type, value: data.value });
      setCouponSuccess('Coupon applied.');
      setCouponCode('');
    } catch {
      setCouponError('Could not check that code. Try again.');
    }
  };

  const handleCheckoutClick = () => {
    // Gift wrap, the order note and the coupon live in the cart context, so
    // checkout reads them directly. They used to be passed as route params
    // that pageToPath silently dropped for /checkout.
    onNavigate('checkout');
  };

  const formatVal = (v) => formatPrice(v);

  const remainingForFreeShipping = shippingRates.thresholdPaise - (cartSubtotal - discountAmount);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Your Bag
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Shopping Cart</h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Review your items, apply vouchers, and proceed to the payment checkout section.
        </p>
      </div>

      {!hydrated ? (
        // The cart lives in localStorage, which is unreadable during the server
        // render and for the first client frame. Without this a returning
        // customer sees "Your bag is empty" flash before their items appear.
        <div className="rounded-panel border border-dashed border-white/10 bg-white/3 p-12 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-zinc-700 animate-pulse" />
          <p className="mt-4 text-xs uppercase tracking-widest text-zinc-600">Loading your bag…</p>
        </div>
      ) : cartItems.length === 0 ? (
        <div className="rounded-panel border border-dashed border-white/10 bg-white/3 p-12 text-center">
          <ShoppingBag className="mx-auto h-12 w-12 text-zinc-500 animate-pulse" />
          <h3 className="text-xl font-semibold text-white uppercase tracking-wider mt-4">Your bag is empty</h3>
          <p className="mt-2 text-xs text-zinc-500 max-w-sm mx-auto">
            You have not added any activewear drop pieces to your bag yet.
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
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          {/* Left: Items Lists */}
          <div className="space-y-6">
            {/* Free Shipping Alert Banner */}
            {remainingForFreeShipping > 0 ? (
              <div className="rounded-2xl border border-white/8 bg-white/3 p-4 flex gap-3 items-center">
                <Info className="h-5 w-5 text-red-400 shrink-0" />
                <p className="text-xs text-zinc-400">
                  Add <strong className="text-white">{formatVal(remainingForFreeShipping)}</strong> more to unlock{' '}
                  <strong className="text-red-400">Free Express Shipping</strong>.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-green-500/25 bg-green-500/10 p-4 flex gap-3 items-center">
                <Check className="h-5 w-5 text-green-400 shrink-0" />
                <p className="text-xs text-green-200">
                  Congratulations! You have unlocked <strong className="text-green-400">Free Express Shipping</strong> on this drop order.
                </p>
              </div>
            )}

            <div className="rounded-modal border border-white/8 bg-white/3 p-6 space-y-4">
              {cartItems.map((item) => (
                <div
                  key={item.lineId}
                  className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/5 pb-4 last:border-b-0 last:pb-0"
                >
                  <div className="flex gap-4 items-center">
                    <img
                      src={getOptimizedCloudinaryUrl(item.image, 'thumb')}
                      alt={item.name}
                      className="h-20 w-16 rounded-xl object-cover bg-black border border-white/5"
                    />
                    <div>
                      <h4 className="text-sm font-semibold text-white uppercase tracking-wider">{item.name}</h4>
                      <p className="text-label text-zinc-500 uppercase mt-0.5">
                        Size: <span className="text-zinc-300 font-bold">{item.selectedSize || 'M'}</span> · Color:{' '}
                        <span className="text-zinc-300 font-bold">{item.selectedColor || 'Black'}</span>
                      </p>
                      <p className="text-xs text-red-400 font-bold mt-1">{formatVal(item.pricePaise)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    {/* Quantity Selector */}
                    <div className="flex items-center justify-between rounded-full border border-white/10 bg-black/45 h-10 px-3 w-28">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.lineId, item.qty - 1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="text-zinc-500 hover:text-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-xs font-semibold text-white">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.lineId, item.qty + 1)}
                        disabled={item.qty >= MAX_QTY_PER_LINE}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="text-zinc-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.lineId)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="text-zinc-500 hover:text-red-400 transition"
                      title="Remove product"
                    >
                      <Trash2 className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Note & Gift wrap */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Special instructions */}
              <div className="rounded-modal border border-white/8 bg-white/3 p-6 space-y-3">
                <span className="block text-label uppercase tracking-widest text-zinc-500 font-bold">
                  Special Instructions
                </span>
                <textarea
                  rows={4}
                  value={orderNote}
                  maxLength={500}
                  onChange={(e) => onOrderNoteChange(e.target.value)}
                  placeholder="e.g. Leave package by the door, pack inside double wraps..."
                  className="w-full rounded-2xl border border-white/10 bg-black/45 px-4 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40 resize-none"
                />
                {/* The order endpoint rejects a note over 500 characters. */}
                <span className="block text-right text-micro text-zinc-600">
                  {orderNote.length}/500
                </span>
              </div>

              {/* Gift wrapping addon */}
              <div className="rounded-modal border border-white/8 bg-white/3 p-6 flex flex-col justify-between">
                <div>
                  <span className="block text-label uppercase tracking-widest text-zinc-500 font-bold mb-1">
                    Premium Gift Wrapping
                  </span>
                  <p className="text-xs text-zinc-500 leading-normal">
                    Pack items inside a high-matte dark SLYTH logo box with customized greeting notes. Add {formatPrice(GIFT_WRAP_PAISE)}.
                  </p>
                </div>
                <div className="pt-4 flex items-center justify-between border-t border-white/5">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={giftWrap}
                      onChange={(e) => onGiftWrapChange(e.target.checked)}
                      className="rounded border-white/10 bg-black/45 text-red-400 focus:ring-0"
                    />
                    <span className="text-xs text-zinc-300 font-semibold uppercase">Add Gift Wrapping</span>
                  </label>
                  <Gift className="h-5 w-5 text-red-400" />
                </div>
              </div>
            </div>

          </div>

          {/* Right side: Pricing Summary breakdown */}
          <div className="h-fit space-y-6">
            <div className="rounded-modal border border-white/8 bg-white/3 p-6 space-y-4">
              <h3 className="text-base font-bold text-white uppercase tracking-wider pb-2 border-b border-white/8">
                Order Summary
              </h3>

              <div className="space-y-3 text-xs text-zinc-400">
                <div className="flex justify-between">
                  <span>Cart Subtotal</span>
                  <span className="text-white">{formatVal(cartSubtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-red-400">
                    <span>Coupon Discount</span>
                    <span>-{formatVal(discountAmount)}</span>
                  </div>
                )}
                {giftWrap && (
                  <div className="flex justify-between">
                    <span>Gift Wrapping Addon</span>
                    <span className="text-white">{formatVal(giftWrapFee)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Estimated Shipping</span>
                  <span className="text-white">{shipping === 0 ? 'FREE' : formatVal(shipping)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST Taxes (5%)</span>
                  <span className="text-white">{formatVal(taxes)}</span>
                </div>

                <div className="flex justify-between items-center text-sm font-bold text-white pt-3 border-t border-white/5">
                  <span>Order Total</span>
                  <span className="text-xl text-red-500 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.4)]">
                    {formatVal(cartTotal)}
                  </span>
                </div>
              </div>

              {/* Coupon inputs. The placeholder no longer suggests SLYTH20 /
                  FREE500 -- those codes are not in the coupons table, so the
                  store was recommending codes guaranteed to fail. */}
              <form onSubmit={handleApplyCouponSubmit} className="pt-2">
                <label className="block text-micro uppercase tracking-wider text-zinc-400 mb-1.5 font-semibold">
                  Promo Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter code"
                    className="flex-1 rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-red-500/40"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-white px-4 py-2 text-label font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
                  >
                    Apply
                  </button>
                </div>

                {couponError && <p className="mt-1 text-label text-red-400 font-semibold">{couponError}</p>}
                {/* The coupon stopped applying because the cart changed --
                    say so, rather than letting the discount vanish silently. */}
                {couponDropped && !couponError && (
                  <p className="mt-1 text-label text-amber-400 font-semibold">{couponDropped}</p>
                )}
                {couponSuccess && <p className="mt-1 text-label text-green-400 font-semibold">{couponSuccess}</p>}
                {appliedDiscount.code && (
                  <p className="mt-1.5 text-label text-zinc-400">
                    Active Code:{' '}
                    <span className="text-white font-bold">{appliedDiscount.code}</span> (
                    {appliedDiscount.type === 'percent' ? `${appliedDiscount.value}% off` : `${formatPrice(appliedDiscount.value)} off`})
                  </p>
                )}
              </form>

              {/* Secure checkout redirect */}
              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={handleCheckoutClick}
                  className="w-full rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.3em] text-white hover:bg-red-500 hover:shadow-[0_0_15px_rgba(239,68,68,0.3)] flex items-center justify-center gap-2"
                >
                  Proceed to Checkout
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('shop')}
                  className="w-full rounded-full border border-white/10 bg-white/5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:border-white/10 hover:text-white"
                >
                  Continue Shopping
                </button>
              </div>
            </div>

            {/* Extra assurance card */}
            <div className="rounded-modal border border-white/8 bg-white/3 p-5 flex gap-2">
              <ShieldCheck className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <p className="text-label text-zinc-500 leading-normal">
                Payments are securely managed. SLYTH systems encrypt credit card numbers and personal info using SSL layers.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
