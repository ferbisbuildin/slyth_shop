import 'server-only';

import { createServiceClient } from './supabase/server';
import { unstable_cache, revalidateTag, revalidatePath } from 'next/cache';

export const DEFAULT_ANNOUNCEMENT = {
  enabled: true,
  text: 'Limited Drop 01 Live Now',
  targetDate: '2026-12-31T23:59:59',
  link: '/shop?collection=Drop+01',
  highlight: 'Free Shipping Over ₹999',
};

async function fetchAnnouncementBanner() {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from('admin_audit_log')
      .select('detail')
      .eq('action', 'site.announcement')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data?.detail) {
      return { ...DEFAULT_ANNOUNCEMENT, ...data.detail };
    }
  } catch (err) {
    console.warn('[announcement] Fallback to default banner settings:', err?.message ?? err);
  }

  return DEFAULT_ANNOUNCEMENT;
}

/**
 * Fetch the active announcement banner and countdown timer settings.
 * Cached for maximum storefront performance with on-demand invalidation.
 */
export const getAnnouncementBanner = unstable_cache(
  fetchAnnouncementBanner,
  ['site_announcement_banner'],
  { tags: ['announcement'], revalidate: 60 }
);

/**
 * Update the announcement banner and timer settings with an audited admin entry.
 */
export async function updateAnnouncementBanner(admin, patch) {
  const supabase = createServiceClient();
  const current = await getAnnouncementBanner();
  const updated = {
    ...current,
    ...patch,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from('admin_audit_log').insert({
    actor_id: admin.id,
    actor_email: admin.email,
    action: 'site.announcement',
    target_type: 'announcement_banner',
    target_id: 'top_banner',
    detail: updated,
  });

  if (error) {
    throw new Error(`Failed to save announcement: ${error.message}`);
  }

  revalidateTag('announcement');
  revalidatePath('/', 'layout');
  revalidatePath('/shop');
  return updated;
}
