import Chrome from '@/components/layout/Chrome';
import { getAnnouncementBanner } from '@/lib/announcement';
import { getActiveCategories } from '@/lib/categories';
import { getShippingRates } from '@/lib/settings';


/**
 * The storefront shell. Every customer-facing route renders inside it.
 *
 * This layout is a Server Component. It fetches the active announcement banner
 * and live active categories directly from the server on demand, passing
 * them down to Chrome, Navbar, and Footer without client-side lag.
 */
export default async function ShopLayout({ children }) {
  const [banner, categories, shipping] = await Promise.all([
    getAnnouncementBanner(),
    getActiveCategories(),
    getShippingRates(),
  ]);
  return (
    <Chrome banner={banner} categories={categories} shipping={shipping}>
      {children}
    </Chrome>
  );
}
