'use client';

import { useRouter } from 'next/navigation';

import { pageToPath } from '@/lib/navigate';

import CartView from './CartView';
import { useCart } from './providers';

/**
 * The coupon, gift wrap and order note come from the cart context rather than
 * local state. They were `useState` here and again in CheckoutClient, and
 * /cart and /checkout are separate routes -- so a coupon applied here was gone
 * by checkout and the customer was charged full price against the discounted
 * total they had just been shown.
 */
export default function CartClient() {
  const router = useRouter();
  const cart = useCart();

  return (
    <CartView
      cartItems={cart.items}
      hydrated={cart.hydrated}
      onUpdateQty={cart.updateQty}
      onRemoveItem={cart.removeItem}
      onNavigate={(page, params) => router.push(pageToPath(page, params))}
      appliedDiscount={cart.appliedDiscount}
      onApplyCoupon={cart.applyDiscount}
      couponDropped={cart.couponDropped}
      giftWrap={cart.giftWrap}
      onGiftWrapChange={cart.setGiftWrap}
      orderNote={cart.orderNote}
      onOrderNoteChange={cart.setOrderNote}
    />
  );
}
