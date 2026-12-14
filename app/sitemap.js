import { siteUrl } from '@/lib/site-url';
import { getAllProductSlugs } from '@/lib/products';

export const revalidate = 3600;

const STATIC = ['', '/shop', '/collections', '/support', '/track'];
const PAGES = [
  'about-us', 'faqs', 'shipping-policy', 'refund-policy',
  'privacy-policy', 'terms-of-service', 'care-instructions', 'size-guide',
];

export default async function sitemap() {
  const base = siteUrl();
  let slugs = [];
  try {
    slugs = await getAllProductSlugs();
  } catch (err) {
    // A catalog outage should still serve the static entries.
    console.error('[sitemap]', err?.message ?? err);
  }
  return [
    ...STATIC.map((p) => ({ url: `${base}${p}`, changeFrequency: 'daily', priority: p ? 0.7 : 1 })),
    ...PAGES.map((s) => ({ url: `${base}/pages/${s}`, changeFrequency: 'monthly', priority: 0.3 })),
    ...slugs.map((s) => ({ url: `${base}/product/${s}`, changeFrequency: 'weekly', priority: 0.8 })),
  ];
}
