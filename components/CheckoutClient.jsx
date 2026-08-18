'use client';

import { useRouter } from 'next/navigation';

import { pageToPath } from '@/lib/navigate';

import CheckoutView from './CheckoutView';
import { useCart } from './providers';

export default function CheckoutClient() {
  const router = useRouter();
  const cart = useCart();

  /**
   * The real place-order handler. Maps the cart to the { variantId, qty } shape
   * POST /api/orders expects -- what to buy, never how much -- and lets the
   * server price it. Returns { ok, merchantOrderId, totalPaise } or
   * { ok: false, error }.
   *
   * The coupon, gift wrap and order note come from the cart context rather than
   * local state, so they survive the /cart -> /checkout navigation. They used
   * to be re-declared here as `useState`, which meant a coupon applied on the
   * cart page silently vanished and the customer was charged full price.
   *
   * COD confirms server-side and we clear the cart. PhonePe returns a
   * redirectUrl to the hosted checkout page; the cart is deliberately NOT
   * cleared then, because nothing is paid until PhonePe says so -- if the
   * customer abandons that page, their cart must still be there.
   */
  const handlePlaceOrder = async (details) => {
    const purchasable = cart.items.filter((l) => l.variantId);
    const dropped = cart.items.length - purchasable.length;

    if (purchasable.length === 0) {
      return {
        ok: false,
        error: 'Your cart has no purchasable items. Re-add them from a product page so a size is selected.',
      };
    }

    // Refuse rather than quietly charge for a subset. This previously filtered
    // unpurchasable lines out and placed the order anyway, so a customer could
    // be charged for fewer items than their cart showed, with no warning.
    if (dropped > 0) {
      return {
        ok: false,
        error:
          `${dropped} item${dropped > 1 ? 's are' : ' is'} missing a size and cannot be ordered. ` +
          'Please remove and re-add them from the product page.',
      };
    }

    const items = purchasable.map((l) => ({ variantId: l.variantId, qty: l.qty }));

    let res;
    try {
      res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, ...details }),
      });
    } catch {
      return { ok: false, error: 'Network error. Please check your connection and try again.' };
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.error ?? 'Could not place your order.' };
    }

    if (data.paymentMethod === 'PHONEPE') {
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
        return { ok: true, isRedirect: true, merchantOrderId: data.merchantOrderId, totalPaise: data.totalPaise };
      }
      return {
        ok: false,
        error:
          data.error ?? 'Online payment is temporarily unavailable. Please choose Cash on Delivery.',
      };
    }

    cart.clear();
    return { ok: true, merchantOrderId: data.merchantOrderId, totalPaise: data.totalPaise };
  };

  return (
    <CheckoutView
      cartItems={cart.items}
      appliedDiscount={cart.appliedDiscount}
      onApplyCoupon={cart.applyDiscount}
      couponDropped={cart.couponDropped}
      giftWrap={cart.giftWrap}
      orderNote={cart.orderNote}
      onClearCart={cart.clear}
      onNavigate={(page, params) => router.push(pageToPath(page, params))}
      onPlaceOrder={handlePlaceOrder}
    />
  );
}
