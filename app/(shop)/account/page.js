import AccountClient from '@/components/AccountClient';

export const metadata = {
  title: 'Your Account | Slyth',
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountClient />;
}
