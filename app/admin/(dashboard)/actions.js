'use server';

import { requireAdmin } from '@/lib/admin';
import { updateAnnouncementBanner } from '@/lib/announcement';

export async function saveAnnouncementBanner(_prev, formData) {
  const admin = await requireAdmin();

  const text = String(formData.get('text') ?? '').trim();
  const targetDate = String(formData.get('targetDate') ?? '').trim();
  const link = String(formData.get('link') ?? '').trim();
  const highlight = String(formData.get('highlight') ?? '').trim();
  const enabled = formData.get('enabled') === 'on';

  if (!text) {
    return { error: 'Announcement text cannot be empty.' };
  }

  try {
    await updateAnnouncementBanner(admin, {
      text,
      targetDate: targetDate || '2026-12-31T23:59:59',
      link: link || '/shop',
      highlight,
      enabled,
    });

    return { ok: true, success: 'Storefront announcement banner & timer updated successfully!' };
  } catch (err) {
    console.error('[saveAnnouncementBanner]', err);
    return { error: err.message || 'Could not update announcement.' };
  }
}
