import AuthClient from '@/components/AuthClient';

export const metadata = {
  title: 'Sign In | Slyth',
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return <AuthClient />;
}
