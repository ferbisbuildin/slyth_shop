import { siteUrl as getSiteUrl } from '@/lib/site-url';

/**
 * Native Next.js robots.txt generator.
 *
 * Explicitly disallows web crawlers and scrapers from indexing:
 * - /admin (Internal staff portal and management consoles)
 * - /api (Internal service endpoints)
 * - /account (Private customer account pages)
 * - /checkout (Order processing and payment checkout)
 */
export default function robots() {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/',
          '/api/',
          '/account/',
          '/checkout/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
