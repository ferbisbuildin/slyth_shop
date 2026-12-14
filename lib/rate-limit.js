import 'server-only';

/**
 * A small fixed-window rate limiter with no external dependency.
 *
 * It keeps counters in a module-scoped Map, so it is per-process. On a single
 * server (or a warm serverless instance) that is real protection; across many
 * cold serverless instances each keeps its own window, so the effective global
 * limit is (limit x instances). That is a known limitation, not a bug -- it
 * still caps a single attacker hammering one instance, which is the common
 * case, and it degrades safely. When the app moves to multiple always-on
 * instances, swap the store for Upstash Redis behind the same check() signature
 * and nothing else changes.
 *
 * Fixed-window, not sliding: simpler, and the small burst allowed at a window
 * boundary does not matter for the limits here (order creation, login).
 */

const buckets = new Map(); // key -> { count, resetAt }

// Opportunistic cleanup so the Map does not grow without bound under attack.
let lastSweep = 0;
function sweep(now) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
}

/**
 * @param key      stable identifier for the caller (IP + route)
 * @param limit    max requests allowed per window
 * @param windowMs window length in milliseconds
 * @returns { ok, remaining, retryAfterSeconds }
 */
export function check(key, { limit, windowMs }) {
  const now = Date.now();
  sweep(now);

  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  if (entry.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { ok: true, remaining: limit - entry.count, retryAfterSeconds: 0 };
}

/**
 * Best-effort client IP from the proxy headers. On Cloudflare Pages and Vercel
 * these are set by the platform and cannot be spoofed by the client; behind an
 * untrusted proxy they could be, so this is an abuse-mitigation signal, not an
 * authentication one.
 */
export function clientIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0].trim();
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

/**
 * Guard a Route Handler. Returns a 429 Response when the caller is over the
 * limit, or null to proceed.
 */
/**
 * Returns a 429 Response when over the limit, else null. Must be awaited.
 *
 * The in-memory check runs first (free, stops floods from one instance); then
 * a shared Postgres counter (rate_limit_hit, migration 0010) enforces the limit
 * across all serverless instances. If the database check fails, the in-memory
 * result stands rather than blocking real customers.
 */
export async function rateLimit(request, { name, limit, windowMs }) {
  const key = `${name}:${clientIp(request)}`;
  const local = check(key, { limit, windowMs });
  let retryAfter = local.ok ? 0 : local.retryAfterSeconds;

  if (local.ok) {
    try {
      // Dynamic import keeps this module loadable in the plain-node unit test.
      const { createServiceClient } = await import('./supabase/server');
      const { data, error } = await createServiceClient().rpc('rate_limit_hit', {
        p_key: key,
        p_limit: limit,
        p_window_seconds: Math.ceil(windowMs / 1000),
      });
      if (error) throw error;
      retryAfter = Number(data) || 0;
    } catch (err) {
      console.warn('[rate-limit] shared check unavailable:', err?.message ?? err);
    }
  }

  if (!retryAfter) return null;

  return new Response(
    JSON.stringify({ error: 'Too many requests. Please slow down.' }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(retryAfter),
      },
    },
  );
}
