import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * Root Security & Routing Middleware.
 *
 * Responsibilities:
 * 1. Subdomain Isolation:
 *    If `ADMIN_HOST` is configured (e.g., admin.slyth.shop), requests to /admin/*
 *    on the public storefront return a 404 to hide the console's existence.
 *    On the admin host, root requests automatically route to /admin.
 * 2. Search Engine Blocking:
 *    Injects `X-Robots-Tag: noindex, nofollow` on all administrative paths.
 * 3. High-Performance Session Refresh & Admin Access Gate:
 *    - Short-circuits unauthenticated public routes in 0ms (no blocking network calls).
 *    - Enforces instant redirect to /admin/login for unauthenticated admin access.
 *    - Leaves DB authorization check to the server component boundary (layout)
 *      to avoid redundant database queries on every navigation.
 */
export async function middleware(request) {
  let response = NextResponse.next({ request });

  const { pathname } = request.nextUrl;
  const host = (
    request.headers.get('x-forwarded-host') ||
    request.headers.get('host') ||
    ''
  ).toLowerCase();

  const adminHost = (process.env.ADMIN_HOST || '').toLowerCase().trim();

  // ─── 1. Subdomain / Host Isolation ──────────────────────────────────────────
  if (adminHost) {
    const isMatchingAdminHost = host === adminHost || host.startsWith(`${adminHost}:`);

    // Attempting to access /admin on the public domain -> Hide with 404
    if (!isMatchingAdminHost && pathname.startsWith('/admin')) {
      return new NextResponse(null, { status: 404 });
    }

    // Browsing root on the admin subdomain -> Send to /admin console
    if (isMatchingAdminHost && pathname === '/') {
      const url = request.nextUrl.clone();
      url.pathname = '/admin';
      return NextResponse.redirect(url);
    }
  }

  // ─── 2. Search Engine Bot Blocking ──────────────────────────────────────────
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  }

  // Redirect /login?next=/admin directly to isolated staff portal
  if (pathname === '/login') {
    const nextParam = request.nextUrl.searchParams.get('next') || '';
    if (nextParam.startsWith('/admin') || nextParam.startsWith('%2Fadmin')) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      if (nextParam !== '/admin' && nextParam !== '%2Fadmin') {
        url.searchParams.set('next', nextParam);
      }
      return NextResponse.redirect(url);
    }
  }

  // ─── 3. Prefetch Bypass (Zero Overhead for Link Hover / Viewport Prefetch) ──
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch';

  if (isPrefetch) {
    return response;
  }

  // ─── 4. Cookie Pre-Check for Blazing Performance ───────────────────────────
  const allCookies = request.cookies.getAll();
  const hasAuthCookie = allCookies.some(
    (c) => c.name.includes('-auth-token') || c.name.startsWith('sb-')
  );

  // Fast-path: Unauthenticated visitor hitting /admin (not login)
  if (pathname.startsWith('/admin')) {
    if (pathname === '/admin/login') {
      return response;
    }
    if (!hasAuthCookie) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      if (pathname !== '/admin') {
        url.searchParams.set('next', pathname);
      }
      return NextResponse.redirect(url);
    }
    // Has auth cookie: Hand off directly to Server Component layout (AdminDashboardLayout)
    // which executes requireAdmin() zero-trust check with React cache().
    // Skipping duplicate blocking getUser() here saves ~700ms on every click!
    return response;
  }

  // Fast-path: Unauthenticated visitor hitting /account
  if (pathname.startsWith('/account')) {
    if (!hasAuthCookie) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
  }

  // Fast-path: Public pages with no auth cookies need no session refresh
  if (!hasAuthCookie && !pathname.startsWith('/account')) {
    return response;
  }

  // ─── 5. Supabase Auth Session Refresh (Only for authenticated customer sessions) ─
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // getClaims refreshes an expired session (writing new cookies above) and
  // verifies the JWT locally, instead of a network round-trip on every page.
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;

  // Customer Account Gate
  if (pathname.startsWith('/account')) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Run on all paths except static assets, images, and favicons
     */
    '/((?!_next/static|_next/image|favicon.ico|favicon.png|favicon.svg|apple-touch-icon.png|images/).*)',
  ],
};
