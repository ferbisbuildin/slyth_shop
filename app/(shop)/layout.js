import Chrome from '@/components/layout/Chrome';
import { getAnnouncementBanner } from '@/lib/announcement';

export const dynamic = 'force-dynamic';

/**
 * The storefront shell. Every customer-facing route renders inside it.
 *
 * This layout is a Server Component. It fetches the active announcement banner
 * & drop countdown timer settings directly from the server on demand, passing
 * it down to Chrome and Navbar without client-side lag.
 */
export default async function ShopLayout({ children }) {
  const banner = await getAnnouncementBanner();
  return <Chrome banner={banner}>{children}</Chrome>;
}
