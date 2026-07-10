'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import CheckoutView from './CheckoutView';
import { useCart } from './providers';

export default function CheckoutClient() {
  const router = useRouter();
  const cart = useCart();
  const [appliedDiscount, setAppliedDiscount] = useState({ code: '', type: '', value: 0 });

  return (
    <CheckoutView
      cartItems={cart.items}
      appliedDiscount={appliedDiscount}
      onApplyCoupon={setAppliedDiscount}
      giftWrap={false}
      orderNote=""
      onClearCart={cart.clear}
      onNavigate={(path) => router.push(path)}
      onSimulateOrder={(num, details) => console.log('order', num, details)}
    />
  );
}
