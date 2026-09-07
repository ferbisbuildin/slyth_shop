import { redirect } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Ticket,
  Users,
  ScrollText,
  LogOut,
} from 'lucide-react';

import { requireAdmin, AdminAuthError } from '@/lib/admin';
import { signOut } from '@/app/(shop)/login/actions';
import AdminNav from '@/components/admin/AdminNav';

export const metadata = {
  title: 'Admin | Slyth',
  robots: { index: false, follow: false },
};

const NAV = [
  { href: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', Icon: ShoppingBag },
  { href: '/admin/products', label: 'Products', Icon: Package },
  { href: '/admin/customers', label: 'Customers', Icon: Users },
  { href: '/admin/coupons', label: 'Coupons', Icon: Ticket },
  { href: '/admin/audit', label: 'Audit Log', Icon: ScrollText },
];

/**
 * The admin shell. Deliberately NOT the storefront chrome -- this is an
 * internal tool, and shipping it the announcement bar, newsletter popup and
 * cart drawer would be absurd.
 *
 * requireAdmin() here is the authorization boundary. The middleware redirects
 * browsers as a convenience, but every route and handler re-checks, because a
 * matcher is one typo away from letting a path through.
 *
 * The nav itself is a client component so it can own the phone drawer and
 * highlight the current page; the sign-out form is passed into it as a slot,
 * because a Server Action cannot be imported by a client component but can be
 * rendered inside one.
 */
export default async function AdminLayout({ children }) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    if (err instanceof AdminAuthError) redirect(err.status === 401 ? '/login?next=/admin' : '/');
    throw err;
  }

  const signOutForm = (
    <form action={signOut}>
      <button
        type="submit"
        className="focus-ring flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-red-400"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </button>
    </form>
  );

  return (
    <div className="min-h-screen bg-canvas text-zinc-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
        <aside className="lg:w-56 lg:shrink-0">
          <AdminNav items={NAV} email={admin.email} signOutSlot={signOutForm} />
        </aside>

        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
