import 'server-only';

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * Supabase client bound to the caller's session, read from httpOnly cookies.
 *
 * This is the third client in the codebase and the distinction matters:
 *   - lib/supabase/client.js  — anon key, browser, RLS applies, no session
 *   - lib/supabase/server.js  — service role, bypasses RLS, never sees a user
 *   - this file               — the logged-in user, RLS applies as *them*
 *
 * Use this to answer "who is asking". Use the service-role client to perform
 * the privileged write, only after this one has told you the asker is allowed.
 */
export async function createSSRClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // The middleware refreshes the session, so this is safe to ignore.
          }
        },
      },
    },
  );
}

import { cache } from 'react';

/**
 * The current user, or null.
 *
 * Wrapped in React cache() to deduplicate requests within a single render pass.
 * Never `getSession()` (unverified). Returns `{ id, email }` from verified JWT claims.
 */
export const getCurrentUser = cache(async function getCurrentUser() {
  const supabase = await createSSRClient();
  // getClaims verifies the JWT signature locally against the project's cached
  // public keys (asymmetric signing keys), skipping the ~300-700ms round-trip
  // getUser makes on every request. On legacy HS256 projects it falls back to
  // getUser internally, so it is never less safe.
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: data.claims.email ?? null };
});

/**
 * The current user's profile, including is_admin, or null when signed out.
 * Cached per-request lifecycle.
 */
export const getCurrentProfile = cache(async function getCurrentProfile() {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createSSRClient();
  const { data } = await supabase
    .from('profiles')
    .select('id, email, full_name, is_admin')
    .eq('id', user.id)
    .maybeSingle();

  return data ?? null;
});

/**
 * The current user, verified with the Auth server (getUser). Slower than
 * getCurrentUser, but honours sign-out and bans immediately rather than at JWT
 * expiry -- use it for admin authorisation.
 */
export const getVerifiedUser = cache(async function getVerifiedUser() {
  const supabase = await createSSRClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
});
