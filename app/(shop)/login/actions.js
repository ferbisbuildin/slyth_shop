'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

import { createSSRClient } from '@/lib/supabase/ssr';

/**
 * Email/password auth as Server Actions.
 *
 * The password is posted to the server and handed straight to Supabase; it
 * never lives in client state and never enters a client bundle. Errors come
 * back as a returned object rather than a thrown exception, so the form can
 * render them.
 */

function safeNext(next) {
  // Only ever redirect to a path on this origin. An open redirect on a login
  // page is a phishing primitive: sign in here, get bounced to an attacker's
  // clone that asks you to "confirm" your password.
  if (typeof next !== 'string' || !next.startsWith('/') || next.startsWith('//')) {
    return '/account';
  }
  return next;
}

export async function signIn(_prevState, formData) {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const next = safeNext(formData.get('next'));

  if (!email || !password) {
    return { error: 'Enter your email and password.' };
  }

  const supabase = await createSSRClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    // Never distinguish "no such user" from "wrong password" -- that turns the
    // login form into an account-enumeration oracle.
    return { error: 'Incorrect email or password.' };
  }

  revalidatePath('/', 'layout');
  redirect(next);
}

export async function signUp(_prevState, formData) {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const fullName = String(formData.get('fullName') ?? '').trim();

  if (!email || !password) {
    return { error: 'Enter an email and a password.' };
  }
  if (password.length < 8) {
    return { error: 'Password must be at least 8 characters.' };
  }

  const supabase = await createSSRClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) {
    return { error: error.message };
  }

  // A profiles row is created by the on_auth_user_created trigger, with
  // is_admin = false. Nothing here can grant admin, by design.
  revalidatePath('/', 'layout');
  redirect('/account');
}

export async function signOut() {
  const supabase = await createSSRClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}
