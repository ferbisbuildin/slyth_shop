import { Suspense } from 'react';
import { redirect } from 'next/navigation';

import AuthForm from '@/components/AuthForm';
import { getCurrentUser } from '@/lib/supabase/ssr';

export const metadata = {
  title: 'Member Sign In & Register | Slyth',
  description: 'Sign in to your Slyth account with email or Google to track orders and save your wishlist.',
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const next = params?.next || '';
  if (next.startsWith('/admin') || next.startsWith('%2Fadmin')) {
    redirect('/admin/login');
  }

  // Already signed in: nothing to do here.
  const user = await getCurrentUser();
  if (user) redirect('/account');

  // AuthForm reads ?next= via useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense>
      <AuthForm />
    </Suspense>
  );
}
