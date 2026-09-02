import { redirect } from 'next/navigation';

import { getMyOrders, getMyProfile } from '@/lib/account';
import AccountClient from '@/components/AccountClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Your Account & Drop Orders | Slyth',
  description: 'Manage your Slyth member profile, saved shipping addresses, and review order status.',
  robots: { index: false, follow: false },
};

/**
 * The account page had no authentication check at all -- middleware.js gates
 * only /admin, and this component rendered unconditionally. A signed-out
 * visitor got a full dashboard showing a fabricated identity and order history.
 *
 * The guard belongs here rather than in the middleware matcher: the data below
 * is fetched under the caller's own session, so RLS is the real backstop, and
 * this redirect is what stops a signed-out visitor seeing an account shell at
 * all.
 */
export default async function AccountPage() {
  const profile = await getMyProfile();
  if (!profile) redirect('/login?next=/account');

  const orders = await getMyOrders();

  return <AccountClient profile={profile} orders={orders} />;
}
