import Link from 'next/link';

import { requireAdmin } from '@/lib/admin';
import { listProductsAdmin } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await listProductsAdmin();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
            {products.length} products
          </span>
          <PageTitle as="h1">Products</PageTitle>
        </div>

        <Link
          href="/admin/products/new"
          className="focus-ring inline-flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 transition"
        >
          + Add Product
        </Link>
      </div>

      <Panel className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead>
              <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <th className="px-5 py-3 font-semibold">Stock</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 text-right font-semibold">Price</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-white/5 transition hover:bg-white/3 motion-reduce:transition-none">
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
                    <span
                      className={
                        p.totalStock === 0
                          ? 'font-bold text-red-400'
                          : p.totalStock <= 5
                            ? 'font-bold text-red-400'
                            : 'text-zinc-300'
                      }
                    >
                      {p.totalStock}
                    </span>
                    <span className="text-zinc-500"> across {p.variants?.length ?? 0} sizes</span>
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
    </div>
  );
}
