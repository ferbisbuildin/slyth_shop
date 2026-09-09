'use client';

import { useRouter } from 'next/navigation';
import CollectionsView from './CollectionsView';

export default function CollectionsClient({ products = [] }) {
  const router = useRouter();
  return (
    <CollectionsView
      products={products}
      onOpenProduct={(slug) => router.push(`/product/${slug}`)}
    />
  );
}
