'use client';

import { useRouter } from 'next/navigation';

import AuthView from './AuthView';

/**
 * Real Supabase Auth lands in Phase 3. Until then this preserves the existing
 * mock flow rather than pretending to authenticate anyone.
 */
export default function AuthClient() {
  const router = useRouter();
  return <AuthView onLoginSuccess={() => router.push('/account')} />;
}
