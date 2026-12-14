import 'server-only';

import { getSetting, setSetting } from './settings';
import { unstable_cache, revalidateTag, revalidatePath } from 'next/cache';

export const DEFAULT_ANNOUNCEMENT = {
  enabled: true,
  text: 'Limited Drop 01 Live Now',
  targetDate: '2026-12-31T23:59:59',
  link: '/shop?collection=Drop+01',
  // Empty = show "Free Shipping Over <current threshold>" from shipping settings.
  highlight: '',
};

async function fetchAnnouncementBanner() {
  return { ...DEFAULT_ANNOUNCEMENT, ...((await getSetting('announcement')) ?? {}) };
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
  const updated = { ...(await fetchAnnouncementBanner()), ...patch };
  await setSetting(admin, 'announcement', updated);

  revalidateTag('announcement');
  revalidatePath('/', 'layout');
  revalidatePath('/shop');
  return updated;
}
