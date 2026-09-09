import Link from 'next/link';
import { AlertTriangle, IndianRupee, Package, ShoppingBag } from 'lucide-react';

import { requireAdmin } from '@/lib/admin';
import { getDashboardStats } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import SectionHeading from '@/components/ui/SectionHeading';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';

export const dynamic = 'force-dynamic';

function Stat({ label, children, Icon }) {
  return (
    <Panel className="p-5">
      <div className="flex items-center gap-2 text-micro font-semibold uppercase tracking-widest text-zinc-400">
        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        {label}
      </div>
      <div className="mt-2 text-2xl font-bold text-white">{children}</div>
    </Panel>
  );
}

export default async function AdminDashboard() {
  await requireAdmin();
  const stats = await getDashboardStats({ days: 30 });

  return (
    <div className="space-y-8">
      <div>
        <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
          Last {stats.days} days
        </span>
        <PageTitle as="h1">Dashboard</PageTitle>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Revenue" Icon={IndianRupee}>
          <Price paise={stats.revenuePaise} />
        </Stat>
        <Stat label="Orders" Icon={ShoppingBag}>
          {stats.orderCount}
        </Stat>
        <Stat label="Orders all-time" Icon={Package}>
          {stats.totalOrders}
        </Stat>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel className="space-y-4 p-6">
          <SectionHeading>Best Sellers</SectionHeading>
          {stats.bestSellers.length === 0 ? (
            <p className="text-xs text-zinc-400">No sales in this period.</p>
          ) : (
            <ul className="space-y-2">
              {stats.bestSellers.map((b) => (
                <li key={b.name} className="flex items-center justify-between text-xs">
                  <span className="truncate text-zinc-300">{b.name}</span>
                  <span className="shrink-0 font-bold text-white">{b.units} sold</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="space-y-4 p-6">
          <SectionHeading>
            Low Stock
          </SectionHeading>
          {stats.lowStock.length === 0 ? (
            <p className="text-xs text-zinc-400">Nothing running low.</p>
          ) : (
            <ul className="space-y-2">
              {stats.lowStock.map((v) => (
                <li key={v.id} className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex min-w-0 items-center gap-2">
                    {v.stock_qty === 0 && (
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-400" aria-hidden="true" />
                    )}
                    <span className="truncate text-zinc-300">
                      {v.product?.name} <span className="text-zinc-500">· {v.size}</span>
                    </span>
                  </span>
                  <Badge variant={v.stock_qty === 0 ? 'sale' : 'accent'}>
                    {v.stock_qty === 0 ? 'Sold out' : `${v.stock_qty} left`}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <Panel className="p-6">
        <SectionHeading>Quick Actions</SectionHeading>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link
            href="/admin/products/new"
            className="focus-ring rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 transition"
          >
            + Add New Product
          </Link>
          <Link
            href="/admin/orders"
            className="focus-ring rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-red-500/40 hover:text-white"
          >
            View Orders
          </Link>
          <Link
            href="/admin/products"
            className="focus-ring rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-red-500/40 hover:text-white"
          >
            Manage Products
          </Link>
          <Link
            href="/admin/coupons"
            className="focus-ring rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-red-500/40 hover:text-white"
          >
            Manage Coupons
          </Link>
          <Link
            href="/admin/customers"
            className="focus-ring rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-red-500/40 hover:text-white"
          >
            Customers
          </Link>
          <Link
            href="/admin/audit"
            className="focus-ring rounded-full border border-white/10 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-200 hover:border-red-500/40 hover:text-white"
          >
            Audit Log
          </Link>
        </div>
      </Panel>
    </div>
  );
}
