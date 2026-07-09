/** @type {import('next').NextConfig} */
const nextConfig = {
  // Leave these as native runtime requires instead of bundling them. Without
  // this, webpack resolves `import('@supabase/supabase-js')` at build time and,
  // when the package is absent, emits a module that throws MODULE_NOT_FOUND as
  // soon as the route file loads — before any env guard can skip the import.
  // Supabase is installed in Phase 2; until then /api/health must not 500.
  serverExternalPackages: ['@supabase/supabase-js'],
};

export default nextConfig;
