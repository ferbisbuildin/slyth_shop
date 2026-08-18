/**
 * The public origin of this deployment.
 *
 * This was duplicated in app/layout.js. It now has a second, less forgiving
 * caller: PhonePe's `redirectUrl`. An OG image pointing at the wrong host is
 * cosmetic; a payment redirect pointing at localhost strands the customer on a
 * dead page *after* they have paid, with no way back to the confirmation. Same
 * value, so it lives in one place.
 *
 * Order of preference: an explicit NEXT_PUBLIC_SITE_URL, then the URL Vercel
 * injects at build time, then localhost for local dev. No trailing slash.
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
