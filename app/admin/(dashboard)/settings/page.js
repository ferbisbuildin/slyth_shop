import { requireAdmin } from '@/lib/admin';
import { getShippingRates, getSiteContent } from '@/lib/settings';
import PageTitle from '@/components/ui/PageTitle';
import SiteSettingsForms from '@/components/admin/SiteSettingsForms';

export const dynamic = 'force-dynamic';

export default async function AdminSettingsPage() {
  await requireAdmin();
  const [shipping, content] = await Promise.all([getShippingRates(), getSiteContent()]);

  return (
    <div className="space-y-6">
      <PageTitle as="h1">Site Settings</PageTitle>
      <SiteSettingsForms shipping={shipping} content={content} />
    </div>
  );
}
