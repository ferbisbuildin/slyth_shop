import { safeGetAllProducts } from '@/lib/catalog';
import CatalogUnavailable from '@/components/CatalogUnavailable';
import CollectionsClient from '@/components/CollectionsClient';

export const metadata = {
  title: 'New Drop Collections | Slyth',
  description: 'Explore our latest seasonal drops, limited releases, and activewear uniforms.',
};

export default async function CollectionsPage() {
  const { products, available } = await safeGetAllProducts();
  if (!available) return <CatalogUnavailable />;

  return <CollectionsClient products={products} />;
}
