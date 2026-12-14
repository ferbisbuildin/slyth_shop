'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';

export async function toggleResolved(formData) {
  const admin = await requireAdmin();
  const id = String(formData.get('id') ?? '');
  const resolved = formData.get('resolved') === 'true';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;

  const { error } = await createServiceClient()
    .from('support_messages')
    .update({ resolved })
    .eq('id', id);
  if (error) {
    console.error('[toggleResolved]', error.message);
    return;
  }
  await audit(admin, 'support.resolve', { targetType: 'support_message', targetId: id, detail: { resolved } });
  revalidatePath('/admin/messages');
}
