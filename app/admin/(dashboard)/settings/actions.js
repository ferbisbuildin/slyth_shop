'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin } from '@/lib/admin';
import { setSetting } from '@/lib/settings';
import { rupeesToPaise } from '@/lib/money';
import { CONTENT_FIELDS } from '@/lib/site-content';

const MAX_TEXT = 10_000;

export async function saveShipping(_prev, formData) {
  const admin = await requireAdmin();
  const threshold = Number(formData.get('threshold'));
  const fee = Number(formData.get('fee'));
  if (!Number.isFinite(threshold) || threshold < 0 || !Number.isFinite(fee) || fee < 0) {
    return { error: 'Enter amounts of ₹0 or more.' };
  }
  try {
    await setSetting(admin, 'shipping', {
      thresholdPaise: rupeesToPaise(threshold),
      feePaise: rupeesToPaise(fee),
    });
  } catch (err) {
    console.error('[saveShipping]', err.message);
    return { error: 'Could not save shipping settings.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function saveContent(_prev, formData) {
  const admin = await requireAdmin();
  const value = {};
  for (const [key, label] of CONTENT_FIELDS) {
    const v = String(formData.get(key) ?? '').trim();
    if (v.length > MAX_TEXT) return { error: `${label} is too long.` };
    if (v) value[key] = v; // blank = fall back to the default text
  }
  try {
    await setSetting(admin, 'content', value);
  } catch (err) {
    console.error('[saveContent]', err.message);
    return { error: 'Could not save site text.' };
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}
