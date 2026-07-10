'use client';

import { useRouter } from 'next/navigation';

import AccountView from './AccountView';
import { useCart, useWishlist } from './providers';

export default function AccountClient() {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();

  return (
    <AccountView
      onNavigate={(path) => router.push(path)}
      onReorderItems={(items) => items.forEach(cart.addItem)}
      wishlistCount={wishlist.count}
    />
  );
}
