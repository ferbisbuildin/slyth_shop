import Chrome from '@/components/layout/Chrome';

/**
 * The storefront shell. Every customer-facing route renders inside it.
 *
 * This layout is a Server Component. Chrome is the only client boundary, so
 * pages below can fetch from the database and render on the server -- which is
 * what makes the catalog crawlable, and was impossible while the whole app was
 * a single 'use client' SPA.
 */
export default function ShopLayout({ children }) {
  return <Chrome>{children}</Chrome>;
}
