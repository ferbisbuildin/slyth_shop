import { safeGetAllProducts } from '@/lib/catalog';
import CatalogUnavailable from '@/components/CatalogUnavailable';
import ShopClient from '@/components/ShopClient';

export const metadata = {
  title: 'Shop All | Slyth',
  description: 'Premium activewear and streetwear. Tees, hoodies, oversized fits, and accessories.',
};

// Server-rendered so the catalog is crawlable. This is the whole reason the
// SPA was split into routes: the previous 'use client' shell shipped an empty
// <div> to Googlebot.
export default async function ShopPage({ searchParams }) {
  const params = await searchParams;
  const { products, available } = await safeGetAllProducts();

  if (!available) return <CatalogUnavailable />;

  return (
    <ShopClient
      products={products}
      initialCategory={params?.category ?? ''}
      initialCollection={params?.collection ?? ''}
      initialSearch={params?.search ?? ''}
    />
  );
}
