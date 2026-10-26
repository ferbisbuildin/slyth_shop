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
 * 3. Session Refresh & Admin Access Gate:
 *    Refreshes Supabase session tokens and enforces instant redirect to
 *    the isolated /admin/login portal for unauthenticated callers.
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

  // ─── 3. Supabase Auth & Session Refresh ────────────────────────────────────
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

  // Authenticate token cryptographically
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

  // Customer Account Gate
  if (pathname.startsWith('/account')) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
  }

  // Admin Console Gate
  if (pathname.startsWith('/admin')) {
    // Allow the isolated staff login portal to render without redirect loop
    if (pathname === '/admin/login') {
      return response;
    }

    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.search = '';
      // Only append ?next= for specific nested admin URLs, keeping root /admin login clean
      if (pathname !== '/admin') {
        url.searchParams.set('next', pathname);
      }
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile?.is_admin) {
      // Signed in as non-admin customer: redirect to staff login with unauthorized notice
      const url = request.nextUrl.clone();
      url.pathname = '/admin/login';
      url.searchParams.set('error', 'unauthorized');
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
