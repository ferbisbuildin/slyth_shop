'use client';

import { createClient } from '@supabase/supabase-js';

/**
 * Browser Supabase client, authenticated with the anon key.
 *
 * The anon key is compiled into the client bundle and is public by design.
 * Every query made through this client is constrained by Row-Level Security,
 * so what it can reach is exactly what an anonymous visitor is allowed to
 * reach: the active catalog, and -- once signed in -- that user's own orders.
 *
 * Anything this client can read, treat as published. Anything it must not
 * read has no RLS policy granting it. See supabase/migrations/0002_rls_policies.sql.
 */
let browserClient;

export function getSupabaseBrowserClient() {
  if (browserClient) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Supabase is not configured: NEXT_PUBLIC_SUPABASE_URL and anon/publishable key must both be set.',
    );
  }

  browserClient = createClient(url, key);
  return browserClient;
}
