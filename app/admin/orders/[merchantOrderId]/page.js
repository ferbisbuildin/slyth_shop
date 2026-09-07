import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

import { requireAdmin } from '@/lib/admin';
import { getOrderDetail } from '@/lib/admin-data';
import { getRefundSummary } from '@/lib/refunds';
import Panel from '@/components/ui/Panel';
import PageTitle from '@/components/ui/PageTitle';
import SectionHeading from '@/components/ui/SectionHeading';
import Price from '@/components/ui/Price';
import Badge from '@/components/ui/Badge';
import OrderActions from '@/components/admin/OrderActions';
import RefundPanel from '@/components/admin/RefundPanel';

export const dynamic = 'force-dynamic';

function statusVariant(status) {
  if (['PAID', 'COD_CONFIRMED', 'FULFILLED'].includes(status)) return 'accent';
  if (['FAILED', 'CANCELLED', 'REFUNDED'].includes(status)) return 'sale';
  return 'neutral';
}

export default async function AdminOrderDetail({ params }) {
  await requireAdmin();
  const { merchantOrderId } = await params;

  const order = await getOrderDetail(merchantOrderId);
  if (!order) notFound();

  // Computed server-side so the amounts the admin sees are the ones the
  // database will check when the refund is requested.
  const refundSummary = await getRefundSummary(merchantOrderId);

  const addr = order.shipping_address ?? {};

  return (
    <div className="space-y-6">
      <Link
        href="/admin/orders"
        className="focus-ring inline-flex items-center gap-1.5 rounded text-xs uppercase tracking-wider text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> All orders
      </Link>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-micro uppercase tracking-widest text-red-400">
            {order.merchant_order_id}
          </span>
          <PageTitle as="h1">Order</PageTitle>
        </div>
        <Badge variant={statusVariant(order.status)}>{order.status.replace('_', ' ')}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Panel className="space-y-4 p-6">
            <SectionHeading>Items</SectionHeading>
            <ul className="space-y-3">
              {(order.order_items ?? []).map((it) => (
                <li key={it.id} className="flex items-center justify-between gap-4 text-xs">
                  <span className="flex min-w-0 items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={it.image_url_snapshot}
                      alt=""
                      className="h-12 w-10 shrink-0 rounded-lg border border-white/5 bg-black object-cover"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-white">{it.name_snapshot}</span>
                      <span className="block text-micro uppercase text-zinc-500">
                        {it.size_snapshot} · {it.color_snapshot} · ×{it.qty}
                      </span>
                    </span>
                  </span>
                  <Price
                    paise={Number(it.price_paise_snapshot) * it.qty}
                    className="shrink-0 font-bold text-white"
                  />
                </li>
              ))}
            </ul>

            <div className="space-y-1.5 border-t border-white/5 pt-4 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <Price paise={Number(order.subtotal_paise)} className="text-white" />
              </div>
              {Number(order.discount_paise) > 0 && (
                <div className="flex justify-between">
                  <span>Discount {order.coupon_code ? `(${order.coupon_code})` : ''}</span>
                  <span className="text-red-400">
                    −<Price paise={Number(order.discount_paise)} />
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping &amp; tax</span>
                <Price paise={Number(order.shipping_paise)} className="text-white" />
              </div>
              <div className="flex justify-between border-t border-white/5 pt-2 text-sm font-bold text-white">
                <span>Total</span>
                <Price paise={Number(order.total_paise)} className="text-red-400" />
              </div>
            </div>
          </Panel>

          <Panel className="space-y-3 p-6">
            <SectionHeading>Customer &amp; Shipping</SectionHeading>
            <dl className="space-y-1.5 text-xs">
              <div className="flex gap-2">
                <dt className="w-20 shrink-0 text-zinc-500">Email</dt>
                <dd className="text-zinc-200">{order.email}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-20 shrink-0 text-zinc-500">Phone</dt>
                <dd className="text-zinc-200">{order.phone}</dd>
              </div>
              <div className="flex gap-2">
                <dt className="w-20 shrink-0 text-zinc-500">Address</dt>
                <dd className="text-zinc-200">
                  {[addr.name, addr.line1, addr.city, addr.pincode].filter(Boolean).join(', ') || '—'}
                </dd>
              </div>
              {order.order_note && (
                <div className="flex gap-2">
                  <dt className="w-20 shrink-0 text-zinc-500">Note</dt>
                  <dd className="text-zinc-200">{order.order_note}</dd>
                </div>
              )}
            </dl>
          </Panel>

          {(order.payments ?? []).length > 0 && (
            <Panel className="space-y-3 p-6">
              <SectionHeading>Payments</SectionHeading>
              <ul className="space-y-2 text-xs">
                {order.payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between">
                    <span className="text-zinc-400">
                      {p.provider} · <span className="font-mono">{p.provider_txn_id ?? '—'}</span>
                    </span>
                    <span className="flex items-center gap-3">
                      <Badge variant={p.state === 'COMPLETED' ? 'accent' : 'neutral'}>{p.state}</Badge>
                      <Price paise={Number(p.amount_paise)} className="text-white" />
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </div>

        <div className="h-fit space-y-6">
          <Panel className="space-y-4 p-6">
            <SectionHeading>Actions</SectionHeading>
            <OrderActions merchantOrderId={order.merchant_order_id} status={order.status} />
          </Panel>

          {/* Refunds are their own panel: they are the one action here that
              moves money outward and cannot be reversed from this screen. */}
          {refundSummary && (
            <Panel className="space-y-4 p-6">
              <RefundPanel
                merchantOrderId={order.merchant_order_id}
                summary={refundSummary}
              />
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
