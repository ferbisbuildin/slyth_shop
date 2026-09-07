/**
 * Security response headers, applied to every route.
 *
 * frame-ancestors 'none' is the clickjacking defence -- it stops the admin
 * panel (or any page) being framed by an attacker's site to trick a logged-in
 * admin into clicking through an invisible overlay. X-Frame-Options is the
 * legacy equivalent for older browsers.
 *
 * A full script-src CSP is deliberately not set here: Next.js emits inline
 * bootstrap scripts that need a per-request nonce to be CSP-safe, which is a
 * larger change than this pass. These headers are the high-value, zero-risk
 * subset.
 */
const securityHeaders = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Leave these as native runtime requires instead of bundling them. Without
  // this, webpack resolves `import('@supabase/supabase-js')` at build time and,
  // when the package is absent, emits a module that throws MODULE_NOT_FOUND as
  // soon as the route file loads — before any env guard can skip the import.
  // Supabase is installed in Phase 2; until then /api/health must not 500.
  serverExternalPackages: ['@supabase/supabase-js', '@supabase/ssr'],
  // Monorepo stray lockfile at C:\Users\varda\package-lock.json makes Next
  // infer the wrong workspace root. Pin it to this project so tracing is correct.
  outputFileTracingRoot: process.cwd(),

  // Product images uploaded through the admin live in Supabase Storage (see
  // migration 0010), so their host must be allowed here. The storefront
  // currently renders them with a plain <img>, which needs no allowlist -- this
  // is so that switching a product image to next/image later does not fail with
  // an "un-configured host" error that looks like a broken upload.
  images: {
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL
      ? [
          {
            protocol: 'https',
            hostname: new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,
            pathname: '/storage/v1/object/public/**',
          },
        ]
      : [],
  },

  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

export default nextConfig;
