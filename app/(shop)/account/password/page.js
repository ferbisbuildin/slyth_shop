import { redirect } from 'next/navigation';

import { getCurrentUser } from '@/lib/supabase/ssr';
import PasswordForm from '@/components/PasswordForm';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Set a New Password | Slyth',
  description: 'Update or reset your Slyth member account security credentials.',
  robots: { index: false, follow: false },
};

/**
 * Where a password-recovery link lands, after /auth/callback has exchanged the
 * emailed code for a session.
 *
 * Requiring a session is the authorisation: only someone who followed a valid
 * link from the account's own inbox has one. Anyone arriving without it is sent
 * to request a fresh link rather than shown a form that cannot work.
 */
export default async function PasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?reset=expired');

  return <PasswordForm email={user.email ?? ''} />;
}
