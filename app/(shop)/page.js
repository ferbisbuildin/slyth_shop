import { safeGetAllProducts } from '@/lib/catalog';
import { getActiveCategories } from '@/lib/categories';
import CatalogUnavailable from '@/components/CatalogUnavailable';
import HomeClient from '@/components/HomeClient';

export const metadata = {
  title: 'Slyth | Built in Silence. Respected Forever.',
  description:
    'Slyth - Uncompromising premium apparel for riders, lifters, and rebels. Built in silence, respected forever.',
};

export default async function HomePage() {
  const [{ products, available }, categories] = await Promise.all([
    safeGetAllProducts(),
    getActiveCategories(),
  ]);
  if (!available) return <CatalogUnavailable />;
  return <HomeClient products={products} categories={categories} />;
}
