'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';

import { createSSRClient } from '@/lib/supabase/ssr';
import { check } from '@/lib/rate-limit';
import { absoluteUrl } from '@/lib/site-url';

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
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: absoluteUrl('/auth/callback?next=/account'),
    },
  });

  if (error) {
    // Log the detail; return a generic message. Supabase auth errors can echo
    // password-policy internals and rate-limit specifics to an unauthenticated
    // caller.
    console.error('[signUp]', error.message);
    return { error: 'Could not create your account. Check your details and try again.' };
  }

  // With email confirmation enabled, signUp returns a user but no session.
  // Redirecting to /account then sent the customer to a page they were not
  // signed in to, with nothing telling them to check their inbox.
  if (!data.session) {
    return {
      success:
        'Check your email to confirm your account. The link expires in an hour.',
    };
  }

  // A profiles row is created by the on_auth_user_created trigger, with
  // is_admin = false. Nothing here can grant admin, by design.
  revalidatePath('/', 'layout');
  redirect('/account');
}

/**
 * Send a password-reset email.
 *
 * There was no reset path at all: a customer who forgot their password was
 * locked out permanently, with no way back into their account or order history.
 *
 * Always reports success, even for an address with no account. Saying "no such
 * user" would turn this form into the account-enumeration oracle that signIn
 * deliberately avoids being.
 */
export async function requestPasswordReset(_prevState, formData) {
  const limit = check(await clientKey('reset'), { limit: 5, windowMs: 15 * 60_000 });
  if (!limit.ok) {
    return { error: 'Too many attempts. Please wait a few minutes and try again.' };
  }

  const email = String(formData.get('email') ?? '').trim();
  if (!email) return { error: 'Enter your email address.' };

  const supabase = await createSSRClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: absoluteUrl('/auth/callback?next=/account/password'),
  });

  if (error) {
    // Logged, not surfaced: the response must not differ between a known and
    // an unknown address.
    console.error('[requestPasswordReset]', error.message);
  }

  return {
    success: 'If that email has an account, a reset link is on its way.',
  };
}

/**
 * Set a new password for the user holding a valid recovery session.
 *
 * Reachable only after /auth/callback has exchanged the emailed code for a
 * session, so possession of the email is what authorises the change. There is
 * no "current password" field for that reason -- the recovery link is the
 * proof, and requiring a password the user has by definition forgotten would
 * make the flow useless.
 */
export async function updatePassword(_prevState, formData) {
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirmPassword') ?? '');

  if (password.length < 8) return { error: 'Password must be at least 8 characters.' };
  if (password !== confirm) return { error: 'Those passwords do not match.' };

  const supabase = await createSSRClient();

  // Fails when there is no session, which is exactly what should happen if
  // someone opens this page without a valid recovery link.
  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) {
    return { error: 'This reset link has expired. Please request a new one.' };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error('[updatePassword]', error.message);
    return { error: 'Could not update your password. Please request a new link.' };
  }

  revalidatePath('/', 'layout');
  return { success: 'Your password has been updated.' };
}

export async function signOut() {
  const supabase = await createSSRClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/');
}
