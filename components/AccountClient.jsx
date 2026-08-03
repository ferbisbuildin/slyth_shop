'use client';

import { useRouter } from 'next/navigation';

import { pageToPath } from '@/lib/navigate';

import AccountView from './AccountView';
import { useCart, useWishlist } from './providers';

export default function AccountClient({ profile, orders }) {
  const router = useRouter();
  const cart = useCart();
  const wishlist = useWishlist();

  /**
   * Re-add a past order's items to the cart.
   *
   * Order items are snapshots -- name, size and price as they were when the
   * order was placed -- so they are mapped back into cart lines here. The
   * variantId is what makes a line purchasable; priceCart re-reads the current
   * price server-side regardless, so a price change since the original order is
   * picked up rather than honoured at the old figure.
   *
   * Written as an explicit loop: `items.forEach(cart.addItem)` passed forEach's
   * index and array as extra arguments to addItem.
   */
  const handleReorder = (items) => {
    for (const item of items) {
      cart.addItem({
        id: item.variantId ?? item.name,
        variantId: item.variantId,
        name: item.name,
        pricePaise: item.pricePaise,
        image: item.image,
        selectedSize: item.size,
        selectedColor: item.color,
        qty: item.qty,
      });
    }
    router.push(pageToPath('cart'));
  };

  return (
    <AccountView
      profile={profile}
      orders={orders}
      onNavigate={(page, params) => router.push(pageToPath(page, params))}
      onReorderItems={handleReorder}
      wishlistCount={wishlist.count}
    />
  );
}
