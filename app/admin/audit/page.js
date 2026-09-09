import Link from 'next/link';
import { ScrollText } from 'lucide-react';

import { requireAdmin } from '@/lib/admin';
import { listAuditLog, listAuditActions } from '@/lib/admin-data';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import Badge from '@/components/ui/Badge';
import Pagination from '@/components/admin/Pagination';
import AuditDetail from '@/components/admin/AuditDetail';

export const dynamic = 'force-dynamic';

/**
 * The admin audit log.
 *
 * Every privileged mutation has written a row here since migration 0006, and
 * until now nothing read them back. A log nobody can see does not deter anyone
 * and does not answer "who changed this price".
 *
 * Read-only by construction: there is no action on this page, and the table is
 * append-only (service_role holds SELECT and INSERT, never UPDATE or DELETE --
 * see the grants in 0006).
 */

/** Destructive or money-moving actions are worth picking out of a long list. */
const SEVERE = [
  'order.refund',
  'order.refund.failed',
  'order.cancel',
  'product.delete',
  'coupon.delete',
  'orders.export',
];

function actionVariant(action) {
  if (SEVERE.includes(action)) return 'sale';
  if (action.endsWith('.create')) return 'accent';
  return 'neutral';
}

function formatWhen(iso) {
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Where a target can be opened, when one exists. */
function targetHref(row) {
  if (row.target_type === 'order' && row.target_id) return `/admin/orders/${row.target_id}`;
  if (row.target_type === 'product' && row.target_id) return `/admin/products/${row.target_id}`;
  if (row.target_type === 'coupon') return '/admin/coupons';
  return null;
}

export default async function AdminAuditPage({ searchParams }) {
  await requireAdmin();

  const params = await searchParams;
  const action = params?.action || null;
  const actorEmail = params?.actor || null;
  const page = Number(params?.page) || 1;

  const [{ rows, total, pageCount }, actions] = await Promise.all([
    listAuditLog({ action, actorEmail, page }),
    listAuditActions(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
          {total} {total === 1 ? 'entry' : 'entries'}
        </span>
        <PageTitle as="h1">Audit Log</PageTitle>
        <p className="mt-2 max-w-2xl text-xs text-zinc-400">
          Every privileged action, in order. Append-only — entries cannot be edited or removed
          from here.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form className="flex gap-2" action="/admin/audit">
          {action && <input type="hidden" name="action" value={action} />}
          <input
            type="search"
            name="actor"
            defaultValue={actorEmail ?? ''}
            placeholder="Filter by admin email…"
            aria-label="Filter by admin email"
            className="focus-ring rounded-xl border border-white/10 bg-black/45 px-3.5 py-2 text-xs text-white placeholder:text-zinc-500"
          />
          <button
            type="submit"
            className="focus-ring rounded-full bg-red-600 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500"
          >
            Filter
          </button>
        </form>

        {(action || actorEmail) && (
          <Link
            href="/admin/audit"
            className="focus-ring rounded text-micro uppercase tracking-wider text-zinc-400 hover:text-white"
          >
            Clear
          </Link>
        )}
      </div>

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link
            href={actorEmail ? `/admin/audit?actor=${encodeURIComponent(actorEmail)}` : '/admin/audit'}
            className={`focus-ring rounded-full border px-3.5 py-1.5 text-micro uppercase tracking-widest transition ${
              !action
                ? 'border-red-500/40 bg-red-500/10 text-red-400'
                : 'border-white/10 bg-white/3 text-zinc-400 hover:text-white'
            }`}
          >
            All
          </Link>
          {actions.map((a) => (
            <Link
              key={a}
              href={`/admin/audit?action=${encodeURIComponent(a)}${
                actorEmail ? `&actor=${encodeURIComponent(actorEmail)}` : ''
              }`}
              className={`focus-ring rounded-full border px-3.5 py-1.5 text-micro tracking-widest transition ${
                action === a
                  ? 'border-red-500/40 bg-red-500/10 text-red-400'
                  : 'border-white/10 bg-white/3 text-zinc-400 hover:text-white'
              }`}
            >
              {a}
            </Link>
          ))}
        </div>
      )}

      {rows.length === 0 ? (
        <Panel className="flex flex-col items-center gap-3 p-12 text-center">
          <ScrollText className="h-8 w-8 text-zinc-600" aria-hidden="true" />
          <p className="text-sm font-semibold text-zinc-200">
            {action || actorEmail ? 'Nothing matches that filter.' : 'No entries yet.'}
          </p>
        </Panel>
      ) : (
        <Panel className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-white/8 text-micro uppercase tracking-widest text-zinc-500">
                  <th scope="col" className="px-5 py-3 font-semibold">When</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Admin</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Action</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Target</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Detail</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const href = targetHref(row);
                  return (
                    <tr key={row.id} className="border-b border-white/5 align-top">
                      <td className="whitespace-nowrap px-5 py-3 text-zinc-400">
                        {formatWhen(row.created_at)}
                      </td>
                      <td className="px-5 py-3 text-zinc-300">
                        {/* The account may have been deleted since; the email on
                            the row is a snapshot and outlives it. */}
                        {row.actor_email ?? <span className="text-zinc-600">(removed)</span>}
                      </td>
                      <td className="px-5 py-3">
                        <Badge variant={actionVariant(row.action)}>{row.action}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        {row.target_id ? (
                          href ? (
                            <Link
                              href={href}
                              className="focus-ring rounded font-mono text-red-400 hover:text-white"
                            >
                              {row.target_id.length > 18
                                ? `${row.target_id.slice(0, 18)}…`
                                : row.target_id}
                            </Link>
                          ) : (
                            <span className="font-mono text-zinc-400">{row.target_id}</span>
                          )
                        ) : (
                          <span className="text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3">
                        <AuditDetail detail={row.detail} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Pagination
        basePath="/admin/audit"
        page={page}
        pageCount={pageCount}
        total={total}
        params={{ action, actor: actorEmail }}
      />
    </div>
  );
}
