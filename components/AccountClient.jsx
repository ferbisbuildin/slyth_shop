'use client';

import { useRouter } from 'next/navigation';

import { pageToPath } from '@/lib/navigate';

import AccountView from './AccountView';
import { useCart, useWishlist } from './providers';

export default function AccountClient() {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();

  return (
    <AccountView
      onNavigate={(page, params) => router.push(pageToPath(page, params))}
      onReorderItems={(items) => items.forEach(cart.addItem)}
      wishlistCount={wishlist.count}
    />
  );
}
