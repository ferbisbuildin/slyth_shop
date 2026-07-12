'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { pageToPath } from '@/lib/navigate';

import CheckoutView from './CheckoutView';
import { useCart } from './providers';

export default function CheckoutClient() {
  const router = useRouter();
  const cart = useCart();
  const [appliedDiscount, setAppliedDiscount] = useState({ code: '', type: '', value: 0 });

  /**
   * The real place-order handler. Maps the cart to the { variantId, qty } shape
   * POST /api/orders expects -- what to buy, never how much -- and lets the
   * server price it. Returns { ok, merchantOrderId } or { ok: false, error }.
   *
   * COD confirms server-side and we clear the cart. PhonePe will return a
   * redirectUrl once the payment route exists; until then a PhonePe order is
   * created but not payable, so we say so honestly rather than fake success.
   */
  const handlePlaceOrder = async (details) => {
    const items = cart.items
      .filter((l) => l.variantId)
      .map((l) => ({ variantId: l.variantId, qty: l.qty }));

    if (items.length === 0) {
      return {
        ok: false,
        error: 'Your cart has no purchasable items. Re-add them from a product page so a size is selected.',
      };
    }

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
        return { ok: true, merchantOrderId: data.merchantOrderId };
      }
      return { ok: false, error: 'Online payment is not enabled yet. Please choose Cash on Delivery.' };
    }

    cart.clear();
    return { ok: true, merchantOrderId: data.merchantOrderId };
  };

  return (
    <CheckoutView
      cartItems={cart.items}
      appliedDiscount={appliedDiscount}
      onApplyCoupon={setAppliedDiscount}
      giftWrap={false}
      orderNote=""
      onClearCart={cart.clear}
      onNavigate={(page, params) => router.push(pageToPath(page, params))}
      onPlaceOrder={handlePlaceOrder}
    />
  );
}
