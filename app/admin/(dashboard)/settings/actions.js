'use server';

import { revalidatePath, revalidateTag } from 'next/cache';

import { requireAdmin } from '@/lib/admin';
import { setSetting } from '@/lib/settings';
import { rupeesToPaise } from '@/lib/money';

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
  revalidateTag('shipping');
  revalidatePath('/', 'layout');
  return { ok: true };
}
