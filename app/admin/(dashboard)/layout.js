import { redirect } from 'next/navigation';
import { requireAdmin, AdminAuthError } from '@/lib/admin';
import AdminNavigation from '@/components/admin/AdminNavigation';

export const metadata = {
  title: 'Admin Console | Slyth',
  robots: { index: false, follow: false },
};

/**
 * The authenticated admin dashboard shell.
 *
 * requireAdmin() is the zero-trust server authorization boundary.
 * If unauthenticated or non-admin, redirects immediately to the isolated /admin/login portal.
 */
export default async function AdminDashboardLayout({ children }) {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (err) {
    if (err instanceof AdminAuthError) {
      redirect('/admin/login?error=unauthorized');
    }
    throw err;
  }

  return (
    <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col">
      {/* Navigation (Fixed Left Sidebar on Desktop, Top & Bottom bars on Mobile) */}
      <AdminNavigation adminEmail={admin.email} />

      {/* Main Content Area offset by the fixed sidebar */}
      <div className="flex-1 min-w-0 lg:pl-64 flex flex-col">
        <main id="main" className="flex-1 p-4 sm:p-6 lg:p-10 max-w-7xl w-full mx-auto pb-24 lg:pb-12">
          {children}
        </main>
      </div>
    </div>
  );
}
