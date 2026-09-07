import Link from 'next/link';
import { Users } from 'lucide-react';

import { requireAdmin } from '@/lib/admin';
import { listCustomers } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import Pagination from '@/components/admin/Pagination';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 50;

/**
 * Customers, derived from orders rather than from `profiles`.
 *
 * Checkout is open to guests, so `profiles` holds only the people who created
 * an account — listing that table would silently omit every guest buyer, which
 * for most shops is the majority. Orders are the real customer list.
 *
 * Paged in memory because the aggregation is done in JavaScript (PostgREST
 * cannot GROUP BY without a view). The row cap in listCustomers bounds it.
 */
export default async function AdminCustomersPage({ searchParams }) {
  await requireAdmin();

  const params = await searchParams;
  const search = params?.q || null;
  const page = Math.max(Number(params?.page) || 1, 1);

  const all = await listCustomers({ search });

  const total = all.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const customers = all.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
            {total} {total === 1 ? 'customer' : 'customers'}
          </span>
          <PageTitle as="h1">Customers</PageTitle>
        </div>

        <form className="flex gap-2" action="/admin/customers">
          <input
            type="search"
            name="q"
            defaultValue={search ?? ''}
            placeholder="Email or phone…"
            aria-label="Search customers"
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

      {customers.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 p-12 text-center">
          <Users className="h-8 w-8 text-zinc-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-zinc-200">
            {search ? 'No customer matches that search.' : 'No customers yet.'}
          </p>
          {search && (
            <Link
              href="/admin/customers"
              className="focus-ring rounded text-xs uppercase tracking-wider text-red-400 hover:text-red-300"
            >
              Clear search
            </Link>
          )}
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                  <th scope="col" className="px-5 py-3 font-semibold">Customer</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Phone</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Orders</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Last order</th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">Spent</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.email} className="border-b border-white/5 align-top">
                    <td className="px-5 py-3">
                      {/* Their orders, found by the same email the list is
                          keyed on. */}
                      <Link
                        href={`/admin/orders?q=${encodeURIComponent(c.email)}`}
                        className="focus-ring rounded font-semibold text-white hover:text-red-400"
                      >
                        {c.name || c.email}
                      </Link>
                      {c.name && <p className="text-micro text-zinc-500">{c.email}</p>}
                      {!c.hasAccount && (
                        <span className="mt-1 inline-block text-micro uppercase tracking-wider text-zinc-600">
                          Guest
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-zinc-400">{c.phone || '—'}</td>
                    <td className="px-5 py-3 text-zinc-300">
                      {c.paidCount}
                      {c.orderCount !== c.paidCount && (
                        <span className="text-zinc-600"> of {c.orderCount}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-zinc-400">
                      {new Date(c.lastOrderAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {c.spentPaise > 0 ? (
                        <Price paise={c.spentPaise} className="font-bold text-white" />
                      ) : (
                        <Badge variant="neutral">None</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Pagination
        basePath="/admin/customers"
        page={current}
        pageCount={pageCount}
        total={total}
        params={{ q: search }}
      />
    </div>
  );
}
