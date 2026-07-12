'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';

import { createSSRClient } from '@/lib/supabase/ssr';
import { check } from '@/lib/rate-limit';

/**
 * Email/password auth as Server Actions.
 *
 * The password is posted to the server and handed straight to Supabase; it
 * never lives in client state and never enters a client bundle. Errors come
 * back as a returned object rather than a thrown exception, so the form can
 * render them.
 *
 * A Server Action is a public HTTP endpoint, so these are as reachable to a
 * brute-force script as any /api route -- hence the per-IP throttles below.
 */

async function clientKey(name) {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') ?? '').split(',')[0].trim() || h.get('x-real-ip') || 'unknown';
  return `${name}:${ip}`;
}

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
  // Brute-force / credential-stuffing throttle. 8 attempts per 5 minutes per IP.
  const limit = check(await clientKey('login'), { limit: 8, windowMs: 5 * 60_000 });
  if (!limit.ok) {
    return { error: 'Too many attempts. Please wait a few minutes and try again.' };
  }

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
  // Cap account creation per IP so signup cannot be used to flood auth.users
  // (each row fires the profile trigger). 5 per hour.
  const limit = check(await clientKey('signup'), { limit: 5, windowMs: 60 * 60_000 });
  if (!limit.ok) {
    return { error: 'Too many sign-up attempts. Please try again later.' };
  }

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
    // Log the detail; return a generic message. Supabase auth errors can echo
    // password-policy internals and rate-limit specifics to an unauthenticated
    // caller.
    console.error('[signUp]', error.message);
    return { error: 'Could not create your account. Check your details and try again.' };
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
