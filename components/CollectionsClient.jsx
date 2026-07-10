'use client';

import { useRouter } from 'next/navigation';

import { pageToPath } from '@/lib/navigate';

import CollectionsView from './CollectionsView';

export default function CollectionsClient() {
  const router = useRouter();
  return <CollectionsView onNavigate={(page, params) => router.push(pageToPath(page, params))} />;
}
