'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import CartView from './CartView';
import { useCart } from './providers';

export default function CartClient() {
  const router = useRouter();
  const cart = useCart();
  const [appliedDiscount, setAppliedDiscount] = useState({ code: '', type: '', value: 0 });

  return (
    <CartView
      cartItems={cart.items}
      onUpdateQty={cart.updateQty}
      onRemoveItem={cart.removeItem}
      onNavigate={(path) => router.push(path)}
      onAddToCart={cart.addItem}
      appliedDiscount={appliedDiscount}
      onApplyCoupon={setAppliedDiscount}
    />
  );
}
