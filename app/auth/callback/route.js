import { NextResponse } from 'next/server';

import { createSSRClient } from '@/lib/supabase/ssr';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /auth/callback?code=...&next=/somewhere
 *
 * Where every emailed auth link lands: signup confirmation and password
 * recovery. Supabase sends a one-time code that has to be exchanged for a
 * session cookie; without this route the links in those emails went nowhere,
 * which is why password reset could not exist.
 *
 * The exchange must happen server-side so the session is written as an httpOnly
 * cookie rather than being readable by client JavaScript.
 */
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');

  // Same rule as the login form's `next`: only a path on this origin. An open
  // redirect on an auth callback is a phishing primitive -- follow a genuine
  // Slyth email, land on an attacker's clone that asks you to "confirm" your
  // password.
  const rawNext = searchParams.get('next') ?? '/account';
  const next = rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/account';

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`);
  }

  const supabase = await createSSRClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // Expired or already-used link. Send them back to request a fresh one
    // rather than showing a raw error.
    console.error('[auth/callback]', error.message);
    return NextResponse.redirect(`${origin}/login?error=link_expired`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
