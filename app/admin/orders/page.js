import Link from 'next/link';
import { Download } from 'lucide-react';

import { requireAdmin } from '@/lib/admin';
import { listOrders } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import Pagination from '@/components/admin/Pagination';

export const dynamic = 'force-dynamic';

const STATUSES = [
  'CREATED',
  'PENDING_PAYMENT',
  'PAID',
  'COD_CONFIRMED',
  'FULFILLED',
  'FAILED',
  'CANCELLED',
  'REFUNDED',
];

/** Green for money in, red for money lost, neutral for in-flight. */
function statusVariant(status) {
  if (status === 'PAID' || status === 'COD_CONFIRMED' || status === 'FULFILLED') return 'accent';
  if (status === 'FAILED' || status === 'CANCELLED' || status === 'REFUNDED') return 'sale';
  return 'neutral';
}

export default async function AdminOrdersPage({ searchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const status = params?.status || null;
  const search = params?.q || null;
  const page = Number(params?.page) || 1;

  const { rows: orders, total, pageCount } = await listOrders({ status, search, page });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
            {total} order{total === 1 ? '' : 's'}
          </span>
          <PageTitle as="h1">Orders</PageTitle>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* A plain link, not fetch(): the browser's own download handling
              gets the filename from Content-Disposition and streams the file
              without holding it in memory first. */}
          <a
            href={`/admin/orders/export${status ? `?status=${encodeURIComponent(status)}` : ''}`}
            className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition duration-300 hover:border-red-500/40 hover:text-white motion-reduce:transition-none"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </a>

          <form className="flex gap-2" action="/admin/orders">
            {/* Carried through the GET so searching does not silently clear the
                status filter the admin just chose. */}
            {status && <input type="hidden" name="status" value={status} />}
            <input
              type="search"
              name="q"
              defaultValue={search ?? ''}
              placeholder="Email or order id…"
              aria-label="Search orders"
              className="focus-ring rounded-xl border border-white/10 bg-black/45 px-3.5 py-2 text-xs text-white placeholder:text-zinc-500"
            />
            <button
              type="submit"
              className="focus-ring rounded-full bg-red-600 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Status filter. Each link keeps the current search but drops `page`:
          filtering to a different status should land on its first page, not
          page 7 of a result set that may now be two rows long. */}
      <div className="flex flex-wrap gap-2">
        <Link
          href={search ? `/admin/orders?q=${encodeURIComponent(search)}` : '/admin/orders'}
          className={`focus-ring rounded-full border px-3.5 py-1.5 text-micro uppercase tracking-widest transition ${
            !status ? 'border-red-500/40 bg-red-500/10 text-red-400' : 'border-white/10 bg-white/3 text-zinc-400 hover:text-white'
          }`}
        >
          All
        </Link>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}${search ? `&q=${encodeURIComponent(search)}` : ''}`}
            className={`focus-ring rounded-full border px-3.5 py-1.5 text-micro uppercase tracking-widest transition ${
              status === s ? 'border-red-500/40 bg-red-500/10 text-red-400' : 'border-white/10 bg-white/3 text-zinc-400 hover:text-white'
            }`}
          >
            {s.replace('_', ' ')}
          </Link>
        ))}
      </div>

      <Panel className="overflow-hidden">
        {orders.length === 0 ? (
          <p className="p-12 text-center text-xs uppercase tracking-widest text-zinc-400">
            No orders{status ? ` in ${status.replace('_', ' ')}` : ''}.
          </p>
        ) : (
          // Tables must scroll inside their own container, never the page body.
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-b border-white/5 transition hover:bg-white/3 motion-reduce:transition-none">
                    <td className="px-5 py-3">
                      <Link
                        href={`/admin/orders/${o.merchant_order_id}`}
                        className="focus-ring rounded font-mono text-red-400 hover:text-white"
                      >
                        {o.merchant_order_id.replace('SLYTH_', '').slice(0, 10)}…
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-zinc-300">{o.email}</td>
                    <td className="px-5 py-3 text-zinc-400">
                      {new Date(o.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-3 text-zinc-400">{o.payment_method}</td>
                    <td className="px-5 py-3">
                      <Badge variant={statusVariant(o.status)}>{o.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Price paise={Number(o.total_paise)} className="font-bold text-white" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Pagination
        basePath="/admin/orders"
        page={page}
        pageCount={pageCount}
        total={total}
        params={{ status, q: search }}
      />
    </div>
  );
}
