import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * Two jobs:
 *
 *   1. Refresh the Supabase session on every request. Access tokens are
 *      short-lived; without this the user is silently signed out mid-session.
 *   2. Redirect a browser away from /admin when it has no admin session.
 *
 * Job 2 is a *convenience*, not the security boundary. Every admin Route
 * Handler independently calls requireAdmin() (lib/admin.js), because a
 * middleware matcher is one typo away from letting a path through, and a
 * request can reach a handler by routes the matcher never sees. If you ever
 * find yourself removing a requireAdmin() call because "the middleware already
 * checks", that is the bug.
 */
export async function middleware(request) {
  let response = NextResponse.next({ request });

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

  // getUser, not getSession: this revalidates the JWT rather than trusting the
  // cookie. It also performs the token refresh, which is why it runs on every
  // request and not only on /admin.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/account')) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }
  }

  if (pathname.startsWith('/admin')) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', pathname);
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile?.is_admin) {
      // Signed in but not an admin. Send them to the storefront rather than
      // looping them through /login, which they would pass and bounce again.
      const url = request.nextUrl.clone();
      url.pathname = '/';
      return NextResponse.redirect(url);
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Everything except static assets and images -- the session refresh needs to
     * run on real page requests, and running it on every .png is waste.
     */
    '/((?!_next/static|_next/image|favicon.ico|images/).*)',
  ],
};
