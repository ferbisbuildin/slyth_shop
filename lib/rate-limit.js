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
 * Guard a Server Action, keyed on who is acting rather than where from.
 *
 * A Server Action has no Request object, so `rateLimit` below cannot be used --
 * but the identity key is the better one here anyway. The threat these limits
 * address is a borrowed admin session being used to hammer a destructive action
 * (cancel every order, refund in a loop), and that session follows the actor,
 * not the address. Rate-limiting an admin by IP would also throttle a whole
 * office behind one NAT while doing nothing about the actual case.
 *
 * Returns null to proceed, or `{ error }` in the shape useActionState renders,
 * so a caller can `return` it directly.
 */
export function rateLimitAction(actorId, { name, limit, windowMs }) {
  const result = check(`action:${name}:${actorId ?? 'anonymous'}`, { limit, windowMs });
  if (result.ok) return null;

  return {
    error:
      `That is a lot of requests in a short time. Wait ${result.retryAfterSeconds} ` +
      'seconds and try again.',
  };
}

/**
 * Guard a Route Handler. Returns a 429 Response when the caller is over the
 * limit, or null to proceed.
 */
export function rateLimit(request, { name, limit, windowMs }) {
  const key = `${name}:${clientIp(request)}`;
  const result = check(key, { limit, windowMs });
  if (result.ok) return null;

  return new Response(
    JSON.stringify({ error: 'Too many requests. Please slow down.' }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(result.retryAfterSeconds),
      },
    },
  );
}
