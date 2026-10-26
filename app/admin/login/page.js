import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/supabase/ssr';
import { createServiceClient } from '@/lib/supabase/server';
import AdminLoginForm from '@/components/admin/AdminLoginForm';

export const metadata = {
  title: 'Staff Portal | Slyth Security',
  description: 'Internal console authentication for Slyth staff members.',
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const user = await getCurrentUser();

  if (user) {
    const supabase = createServiceClient();
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.is_admin) {
      redirect('/admin');
    }
  }

  return (
    <div className="min-h-screen bg-[#070709] flex flex-col justify-center items-center px-4 py-12 relative">
      <Suspense>
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
