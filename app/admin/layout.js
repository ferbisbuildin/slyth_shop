import Link from 'next/link';
import { redirect } from 'next/navigation';
import { LayoutDashboard, Package, ShoppingBag, Ticket, LogOut } from 'lucide-react';

import { requireAdmin, AdminAuthError } from '@/lib/admin';
import { signOut } from '@/app/(shop)/login/actions';

export const metadata = {
  title: 'Admin | Slyth',
  robots: { index: false, follow: false },
};

const NAV = [
  { href: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', Icon: ShoppingBag },
  { href: '/admin/products', label: 'Products', Icon: Package },
  { href: '/admin/coupons', label: 'Coupons', Icon: Ticket },
];

/**
 * The admin shell. Deliberately NOT the storefront chrome -- this is an
 * internal tool, and shipping it the announcement bar, newsletter popup and
 * cart drawer would be absurd.
 *
 * requireAdmin() here is the authorization boundary. The middleware redirects
 * browsers as a convenience, but every route and handler re-checks, because a
 * matcher is one typo away from letting a path through.
 */
export default async function AdminLayout({ children }) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    if (err instanceof AdminAuthError) redirect(err.status === 401 ? '/login?next=/admin' : '/');
    throw err;
  }

  return (
    <div className="min-h-screen bg-canvas text-zinc-100">
      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <aside className="hidden w-56 shrink-0 lg:block">
          <div className="sticky top-8 space-y-6">
            <div>
              <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
                Slyth
              </span>
              <p className="mt-1 font-gothic text-2xl uppercase tracking-wide text-white">Admin</p>
            </div>

            <nav className="space-y-1">
              {NAV.map(({ href, label, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-400 transition hover:bg-white/5 hover:text-white motion-reduce:transition-none"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {label}
                </Link>
              ))}
            </nav>

            <div className="space-y-2 border-t border-white/5 pt-4">
              <p className="truncate text-micro uppercase tracking-widest text-zinc-500">
                {admin.email}
              </p>
              <form action={signOut}>
                <button
                  type="submit"
                  className="focus-ring flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-red-400"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </form>
              <Link
                href="/"
                className="focus-ring block rounded-xl px-3 py-2 text-xs uppercase tracking-wider text-zinc-500 hover:text-white"
              >
                ← Storefront
              </Link>
            </div>
          </div>
        </aside>

        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
