'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';

import { createSSRClient } from '@/lib/supabase/ssr';
import { createServiceClient } from '@/lib/supabase/server';
import { check } from '@/lib/rate-limit';

async function clientKey(name) {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  return `${name}:${ip}`;
}

function safeNext(next) {
  if (typeof next === 'string' && next.startsWith('/admin') && !next.startsWith('//')) {
    return next;
  }
  return '/admin';
}

/**
 * Isolated Admin Authentication Action.
 *
 * Dedicated to the Slyth Staff Portal.
 * 1. Hard rate limit: max 5 attempts per 15 minutes per IP to eliminate brute force attacks.
 * 2. Authenticates credentials against Supabase Auth.
 * 3. Immediately checks the public.profiles table using the service role to ensure
 *    `is_admin === true`.
 * 4. If the account is a normal customer account (not an admin), it terminates the session
 *    immediately with signOut() and rejects access.
 * 5. Returns generic error messages to prevent account enumeration.
 */
export async function adminSignIn(_prevState, formData) {
  const limit = check(await clientKey('admin-login'), { limit: 5, windowMs: 15 * 60_000 });
  if (!limit.ok) {
    return { error: 'Too many failed login attempts. Slyth Security lock active. Please wait 15 minutes.' };
  }

  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');
  const next = safeNext(formData.get('next'));

  if (!email || !password) {
    return { error: 'Enter your staff email and password.' };
  }

  const supabase = await createSSRClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data?.user) {
    return { error: 'Invalid staff credentials.' };
  }

  // Ground-truth DB verification of admin role
  const service = createServiceClient();
  const { data: profile } = await service
    .from('profiles')
    .select('is_admin')
    .eq('id', data.user.id)
    .maybeSingle();

  if (!profile?.is_admin) {
    // Revoke session immediately
    await supabase.auth.signOut();
    return { error: 'Access denied. Account is not authorized for staff access.' };
  }

  revalidatePath('/', 'layout');
  revalidatePath('/admin', 'layout');
  redirect(next);
}

export async function adminSignOut() {
  const supabase = await createSSRClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/admin/login');
}
