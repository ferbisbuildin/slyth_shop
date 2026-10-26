import { redirect } from 'next/navigation';
import { requireAdmin, AdminAuthError } from '@/lib/admin';
import AdminNavigation from '@/components/admin/AdminNavigation';

export const metadata = {
  title: 'Admin Console | Slyth',
  robots: { index: false, follow: false },
};

/**
 * The admin shell.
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
    <div className="min-h-screen bg-canvas text-zinc-100 pb-16 lg:pb-0">
      <AdminNavigation adminEmail={admin.email} />

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-6 sm:px-6 lg:px-8">
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
