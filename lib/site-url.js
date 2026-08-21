/**
 * The public origin of this deployment.
 *
 * Single source of truth for both metadata (app/layout.js) and payment
 * redirects (lib/phonepe). Hardcoding https://slyth.fit made OG images and
 * canonicals point at a domain preview builds don't own; using localhost on
 * Vercel strands a customer on a dead page *after* they have paid. Same
 * value, so it lives in one place.
 *
 * Order of preference:
 *  1. NEXT_PUBLIC_SITE_URL if it is not localhost (production/custom domain)
 *  2. VERCEL_PROJECT_PRODUCTION_URL (Vercel's production host)
 *  3. VERCEL_URL (Vercel preview host)
 *  4. NEXT_PUBLIC_SITE_URL even if localhost (local dev)
 *  5. hardcoded localhost fallback
 *
 * No trailing slash.
 */
export function siteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit && !explicit.includes('localhost')) return explicit.replace(/\/+$/, '');

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  if (explicit) return explicit.replace(/\/+$/, '');

  return 'http://localhost:3000';
}

/** An absolute URL on this origin. `path` should start with "/". */
export function absoluteUrl(path) {
  return `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}
