import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { requireAdmin } from '@/lib/admin';
import { getProductAdmin } from '@/lib/admin-data';
import PageTitle from '@/components/ui/PageTitle';
import ProductForm from '@/components/admin/ProductForm';

export const dynamic = 'force-dynamic';

export default async function AdminProductEdit({ params }) {
  await requireAdmin();
  const { id } = await params;

  const product = await getProductAdmin(id);
  if (!product) notFound();

  return (
    <div className="space-y-6">
      <Link
        href="/admin/products"
        className="focus-ring inline-flex items-center gap-1.5 rounded text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All products
      </Link>

      <div>
        <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
          {product.slug}
        </span>
        <PageTitle as="h1">{product.name}</PageTitle>
      </div>

      <ProductForm product={product} />
    </div>
  );
}
