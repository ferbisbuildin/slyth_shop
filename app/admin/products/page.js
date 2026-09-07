import Link from 'next/link';
import { Plus, PackageOpen } from 'lucide-react';

import { requireAdmin } from '@/lib/admin';
import { listProductsAdmin } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import ProductFilters from '@/components/admin/ProductFilters';
import Pagination from '@/components/admin/Pagination';

export const dynamic = 'force-dynamic';

const STATUS_FILTERS = [
  { value: null, label: 'All' },
  { value: 'live', label: 'Live' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'out', label: 'Out of stock' },
];

function stockClass(total) {
  if (total === 0) return 'font-bold text-red-400';
  if (total <= 5) return 'font-bold text-amber-400';
  return 'text-zinc-300';
}

export default async function AdminProductsPage({ searchParams }) {
  await requireAdmin();

  const params = await searchParams;
  const query = typeof params?.q === 'string' ? params.q.trim() : '';
  const status = typeof params?.status === 'string' ? params.status : '';

  const page = Number(params?.page) || 1;

  const { rows: products, total, pageCount } = await listProductsAdmin({
    search: query,
    status,
    page,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
            {total} {total === 1 ? 'product' : 'products'}
            {(query || status) && ' matching'}
          </span>
          <PageTitle as="h1">Products</PageTitle>
        </div>

        <Link
          href="/admin/products/new"
          className="focus-ring inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition duration-300 hover:bg-red-500 motion-reduce:transition-none"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add product
        </Link>
      </div>

      <ProductFilters filters={STATUS_FILTERS} activeStatus={status} query={query} />

      {products.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 p-12 text-center">
          <PackageOpen className="h-8 w-8 text-zinc-600" aria-hidden="true" />
          {query || status ? (
            <>
              <p className="text-sm font-semibold text-zinc-200">No products match that filter.</p>
              <Link
                href="/admin/products"
                className="focus-ring rounded text-xs uppercase tracking-wider text-red-400 hover:text-red-300"
              >
                Clear filters
              </Link>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-zinc-200">No products yet.</p>
              <p className="max-w-sm text-xs text-zinc-400">
                Add your first product and it will appear on the storefront straight away.
              </p>
            </>
          )}
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                  <th scope="col" className="px-5 py-3 font-semibold">Product</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Category</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Stock</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Status</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">Price</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr
                    key={p.id}
                    className="border-b border-white/5 transition hover:bg-white/3 motion-reduce:transition-none"
                  >
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="focus-ring flex items-center gap-3 rounded"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.image_url}
                          alt=""
                          className="h-10 w-8 shrink-0 rounded border border-white/5 bg-black object-cover"
                        />
                        <span className="font-semibold text-white hover:text-red-400">{p.name}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-zinc-400">{p.category}</td>
                    <td className="px-5 py-3">
                      <span className={stockClass(p.totalStock)}>{p.totalStock}</span>
                      <span className="text-zinc-500">
                        {' '}
                        across {p.variants?.length ?? 0}{' '}
                        {(p.variants?.length ?? 0) === 1 ? 'size' : 'sizes'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <Badge variant={p.active ? 'accent' : 'neutral'}>
                        {p.active ? 'Live' : 'Hidden'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Price paise={Number(p.price_paise)} className="font-bold text-white" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Pagination
        basePath="/admin/products"
        page={page}
        pageCount={pageCount}
        total={total}
        params={{ q: query, status }}
      />
    </div>
  );
}
