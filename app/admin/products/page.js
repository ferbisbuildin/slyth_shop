import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireAdmin } from '@/lib/admin';
import { listProductsAdmin } from '@/lib/admin-data';
import PageTitle from '@/components/ui/PageTitle';
import ProductListTable from '@/components/admin/ProductListTable';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await listProductsAdmin();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-500">
            Inventory Catalog
          </span>
          <PageTitle as="h1">Products ({products.length})</PageTitle>
        </div>

        <Link
          href="/admin/products/new"
          className="focus-ring inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 transition shadow-[0_0_15px_rgba(239,68,68,0.3)]"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </Link>
      </div>

      <ProductListTable products={products} />
    </div>
  );
}
