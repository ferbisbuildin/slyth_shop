import { notFound } from 'next/navigation';

import { safeGetAllProducts, safeGetProductBySlug } from '@/lib/catalog';
import CatalogUnavailable from '@/components/CatalogUnavailable';
import ProductClient from '@/components/ProductClient';

/**
 * Prerendered for speed and crawlability, but revalidated.
 *
 * Without this the page is built once and never rebuilt: a price change, a
 * product deactivation, or a sell-out would keep rendering the build-time
 * values indefinitely, and the JSON-LD `availability` would advertise
 * InStock for a sold-out product to search engines. Sixty seconds keeps the
 * static benefit while bounding how stale the page can be.
 *
 * Stock shown here is still a snapshot, which is why priceCart re-reads it
 * server-side at checkout -- the page is a hint, the order is the truth.
 */
export const revalidate = 60;

export async function generateStaticParams() {
  const { products } = await safeGetAllProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { product } = await safeGetProductBySlug(slug);
  if (!product) return { title: 'Product Not Found | Slyth' };

  return {
    title: `${product.name} | Slyth`,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: [product.image],
      type: 'website',
    },
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const { product, available } = await safeGetProductBySlug(slug);

  if (!available) return <CatalogUnavailable />;
  if (!product) notFound();

  const { products } = await safeGetAllProducts();

  // Product structured data, so the price and availability surface in search
  // results. Impossible to emit correctly while the catalog was a client-side
  // array.
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.image,
    description: product.description,
    sku: product.variants[0]?.sku,
    brand: { '@type': 'Brand', name: 'Slyth' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: (product.pricePaise / 100).toFixed(2),
      availability:
        (product.variants ?? []).every((v) => v.stockQty <= 0)
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // JSON.stringify escapes quotes but not `<`, so a product name or
        // description containing `</script>` would close this tag and let the
        // markup after it execute for every visitor. Escaping `<` to its
        // unicode form neutralises the breakout while staying valid JSON.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <ProductClient product={product} allProducts={products} />
    </>
  );
}
