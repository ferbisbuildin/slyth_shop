'use client';

import { useRouter } from 'next/navigation';

import CollectionsView from './CollectionsView';

export default function CollectionsClient() {
  const router = useRouter();
  return <CollectionsView onNavigate={(path) => router.push(path)} />;
}
