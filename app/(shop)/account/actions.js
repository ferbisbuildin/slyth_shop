'use server';

import { revalidatePath } from 'next/cache';

import { createSSRClient, getCurrentUser } from '@/lib/supabase/ssr';

/**
 * Update the signed-in user's display name.
 *
 * Only `full_name`. Migration 0006 grants `update (full_name)` on profiles to
 * `authenticated` -- a column-scoped grant, which is what actually blocks a
 * crafted request from setting is_admin on itself. This action deliberately
 * writes through the session client rather than the service role so that grant
 * and the RLS policy both still apply: a bug here cannot escalate privileges or
 * touch another user's row.
 *
 * A Server Action is a public POST endpoint, so it re-checks the session itself
 * rather than assuming a page guard ran.
 */
export async function updateProfileName(_prevState, formData) {
  const user = await getCurrentUser();
  if (!user) return { error: 'Please sign in again.' };

  const fullName = String(formData.get('fullName') ?? '').trim();

  if (!fullName) return { error: 'Enter your name.' };
  if (fullName.length > 80) return { error: 'That name is too long.' };

  const supabase = await createSSRClient();
  const { error } = await supabase
    .from('profiles')
    .update({ full_name: fullName })
    .eq('id', user.id);

  if (error) {
    console.error('[account] updateProfileName:', error.message);
    return { error: 'Could not save your name. Please try again.' };
  }

  revalidatePath('/account');
  return { success: 'Your name has been updated.' };
}
