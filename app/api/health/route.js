import { NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'node:crypto';

// Never cached, never prerendered — a cached health check reports the past.
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * Compare two secrets without leaking their contents through timing.
 *
 * timingSafeEqual throws on length mismatch, which is itself a timing signal,
 * so hash both sides to a fixed width first. Lengths then always match and the
 * comparison is constant-time over the digest.
 */
function secretsMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length === 0 || b.length === 0) return false;
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * GET /api/health
 *   → { status: 'ok' }. Liveness only. Public, touches nothing.
 *
 * GET /api/health?db=1     (Authorization: Bearer $CRON_SECRET)
 *   → additionally runs one trivial query against Supabase.
 *
 * The ?db=1 form exists solely to reset Supabase's idle timer: free-tier
 * projects pause after 7 consecutive days without a database request, and a
 * paused project takes manual intervention to restore. A cron hitting this
 * daily keeps it awake.
 *
 * It is authenticated because an unauthenticated endpoint that runs a query on
 * every request lets anyone burn the free-tier quota at no cost to themselves.
 */
export async function GET(request) {
  const wantsDb = new URL(request.url).searchParams.get('db') === '1';

  if (!wantsDb) {
    return NextResponse.json({ status: 'ok' });
  }

  // Fail closed. Unset, empty, or whitespace-only must never mean "no auth".
  const expected = (process.env.CRON_SECRET ?? '').trim();
  if (!expected) {
    return NextResponse.json(
      { status: 'error', error: 'CRON_SECRET is not configured' },
      { status: 503 },
    );
  }

  const presented = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!secretsMatch(presented, expected)) {
    return NextResponse.json({ status: 'error', error: 'unauthorized' }, { status: 401 });
  }

  // Supabase lands in Phase 2. Until then, report honestly rather than 500.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ status: 'ok', db: 'not_configured' });
  }

  try {
    // Listed in serverExternalPackages, so this stays a runtime require rather
    // than a bundled module. See next.config.mjs for why that matters here.
    const { createClient } = await import('@supabase/supabase-js');

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false } },
    );

    // Cheapest round-trip that still counts as database activity.
    const { error } = await supabase.from('products').select('id').limit(1);
    if (error) throw error;

    // Release stock held by abandoned PhonePe checkouts (gateway session dies at
    // 15 min; the RPC only touches orders older than 30). Nothing else calls it.
    // shortcut: runs only as often as this cron (daily on Hobby); move to an
    // hourly schedule or pg_cron if abandoned carts tie up scarce stock.
    const { data: expired, error: expireError } = await supabase.rpc('expire_stale_orders');
    if (expireError) console.error('[health] expire_stale_orders failed:', expireError.message);
    // Housekeeping for the shared rate limiter's table.
    await supabase.from('rate_limits').delete().lt('window_start', new Date(Date.now() - 86_400_000).toISOString());

    return NextResponse.json({ status: 'ok', db: 'reachable', expired: expired ?? null });
  } catch (err) {
    // Log detail server-side; return a generic message. Supabase errors can
    // echo connection strings.
    console.error('[health] database ping failed:', err?.message ?? err);
    return NextResponse.json({ status: 'error', db: 'unreachable' }, { status: 503 });
  }
}
