import { safeGetAllProducts } from '@/lib/catalog';
import WishlistClient from '@/components/WishlistClient';

export const metadata = {
  title: 'Your Saved Wishlist | Slyth',
  description: 'View and manage your saved Slyth activewear items.',
};

export default async function WishlistPage() {
  const { products } = await safeGetAllProducts();
  return <WishlistClient allProducts={products} />;
}
