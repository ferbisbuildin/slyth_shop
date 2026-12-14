import Chrome from '@/components/layout/Chrome';
import { getAnnouncementBanner } from '@/lib/announcement';
import { getActiveCategories } from '@/lib/categories';
import { getShippingRates, getSiteContent } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

/**
 * The storefront shell. Every customer-facing route renders inside it.
 *
 * This layout is a Server Component. It fetches the active announcement banner
 * and live active categories directly from the server on demand, passing
 * them down to Chrome, Navbar, and Footer without client-side lag.
 */
export default async function ShopLayout({ children }) {
  const [banner, categories, shipping, content] = await Promise.all([
    getAnnouncementBanner(),
    getActiveCategories(),
    getShippingRates(),
    getSiteContent(),
  ]);
  return (
    <Chrome banner={banner} categories={categories} shipping={shipping} content={content}>
      {children}
    </Chrome>
  );
}
