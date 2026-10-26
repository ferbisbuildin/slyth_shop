import { redirect } from 'next/navigation';
import { safeGetAllProducts } from '@/lib/catalog';
import { getActiveCategories } from '@/lib/categories';
import CatalogUnavailable from '@/components/CatalogUnavailable';
import ShopClient from '@/components/ShopClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Shop All | Slyth',
  description: 'Premium activewear and streetwear. Tees, hoodies, oversized fits, and active uniforms.',
};

// Server-rendered so the catalog is crawlable. This is the whole reason the
// SPA was split into routes: the previous 'use client' shell shipped an empty
// <div> to Googlebot.
export default async function ShopPage({ searchParams }) {
  const params = await searchParams;
  const [{ products, available }, activeCategories] = await Promise.all([
    safeGetAllProducts(),
    getActiveCategories(),
  ]);

  if (!available) return <CatalogUnavailable />;

  // Validate requested category: if an admin deleted a category, redirect to /shop
  // so the stale category route ceases to exist in the browser and search engines.
  const requestedCat = typeof params?.category === 'string' ? params.category.trim() : '';
  const matchingCat = activeCategories.find(
    (c) => c.toLowerCase() === requestedCat.toLowerCase()
  );

  if (requestedCat && requestedCat.toLowerCase() !== 'all' && !matchingCat) {
    redirect('/shop');
  }

  const initialCategory = matchingCat || (requestedCat.toLowerCase() === 'all' ? 'All' : '');

  return (
    <ShopClient
      products={products}
      availableCategories={activeCategories}
      initialCategory={initialCategory}
      initialCollection={params?.collection ?? ''}
      initialSearch={params?.search ?? ''}
    />
  );
}
