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
  // Compress assets using gzip / brotli for faster network transfer
  compress: true,

  // Leave these as native runtime requires instead of bundling them. Without
  // this, webpack resolves `import('@supabase/supabase-js')` at build time and,
  // when the package is absent, emits a module that throws MODULE_NOT_FOUND as
  // soon as the route file loads — before any env guard can skip the import.
  // Supabase is installed in Phase 2; until then /api/health must not 500.
  serverExternalPackages: ['@supabase/supabase-js', '@supabase/ssr', 'nodemailer'],
  // Monorepo stray lockfile at C:\Users\varda\package-lock.json makes Next
  // infer the wrong workspace root. Pin it to this project so tracing is correct.
  outputFileTracingRoot: process.cwd(),

  images: {
    // Disable Next.js edge image proxy to prevent double-billing on Vercel and Cloudinary.
    // Cloudinary CDN delivers pre-optimized f_auto,q_auto directly to users.
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 31536000,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },

  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        source: '/admin/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/login',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/images/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/favicon.svg',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/favicon.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/favicon.ico',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/apple-touch-icon.png',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/icon.svg',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
};

export default nextConfig;
