import { safeGetAllProducts } from '@/lib/catalog';
import WishlistClient from '@/components/WishlistClient';

export const metadata = { title: 'Your Wishlist | Slyth' };

export default async function WishlistPage() {
  const { products } = await safeGetAllProducts();
  return <WishlistClient allProducts={products} />;
}
