import { requireAdmin } from '@/lib/admin';
import PageTitle from '@/components/ui/PageTitle';
import NewProductForm from '@/components/admin/NewProductForm';

export const dynamic = 'force-dynamic';

export default async function AdminNewProductPage() {
  await requireAdmin();

  return (
    <div className="space-y-6">
      <div>
        <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
          Catalog
        </span>
        <PageTitle as="h1">Add New Product</PageTitle>
      </div>

      <NewProductForm />
    </div>
  );
}
