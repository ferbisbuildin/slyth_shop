import 'server-only';

import { createClient } from '@supabase/supabase-js';

/**
 * Service-role Supabase client. Bypasses Row-Level Security entirely.
 *
 * The `server-only` import above is load-bearing: if any client component ever
 * pulls this module into its graph, the build fails rather than shipping the
 * service-role key to browsers. Do not remove it, and do not re-export
 * anything from here through a module a client component imports.
 *
 * Use this for: order creation, payment mutation, stock decrement, webhook
 * handling, coupon validation -- anything the customer must not be able to
 * forge. Never use it to answer a request without first checking who is
 * asking; this client has no notion of the current user.
 *
 * For reading the signed-in user's own data, prefer the RLS-constrained
 * client so the database enforces ownership rather than your `where` clause.
 */
let cachedServiceClient = null;

export function createServiceClient() {
  if (cachedServiceClient) return cachedServiceClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Supabase is not configured: NEXT_PUBLIC_SUPABASE_URL and ' +
        'SUPABASE_SERVICE_ROLE_KEY must both be set.',
    );
  }

  cachedServiceClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedServiceClient;
}
