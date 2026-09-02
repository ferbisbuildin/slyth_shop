import Link from 'next/link';

import { reconcileOrder } from '@/lib/payments';
import { getOrderByMerchantId } from '@/lib/orders';
import PaymentReturnClient from '@/components/PaymentReturnClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Payment Status & Verification | Slyth',
  description: 'View the transaction confirmation and status for your recent Slyth order.',
  robots: { index: false, follow: false },
};

/**
 * Where PhonePe sends the browser after the hosted checkout page.
 *
 * The landing itself proves nothing -- a customer can type this URL, and the
 * redirect carries no outcome we could trust if it did. So this page asks
 * PhonePe directly what happened (`reconcileOrder`) and renders that.
 *
 * It races the webhook by design. Both funnel through settleOrder, whose status
 * transitions carry a `WHERE status = expected` guard, so whichever arrives
 * first performs the transition and the other is a no-op. The customer sees the
 * truth either way, without waiting on a callback that may be delayed.
 */
export default async function PaymentReturnPage({ searchParams }) {
  const params = await searchParams;
  const merchantOrderId = typeof params?.order === 'string' ? params.order : '';

  if (!merchantOrderId) {
    return <ReturnShell title="Nothing to show" body="No order was referenced in this link." />;
  }

  let status = null;
  let order = null;

  try {
    // Settle first, then read -- so the row reflects the outcome we just
    // confirmed rather than the state it was in before.
    status = await reconcileOrder(merchantOrderId);
    order = await getOrderByMerchantId(merchantOrderId);
  } catch (err) {
    console.error('[checkout/return]', err?.message ?? err);
  }

  if (!order) {
    return (
      <ReturnShell
        title="Order not found"
        body="We could not find that order. If you were charged, contact support with your payment reference and we will resolve it."
      />
    );
  }

  const paid = order.status === 'PAID' || order.status === 'FULFILLED';
  const pending = order.status === 'PENDING_PAYMENT' || order.status === 'CREATED';

  return (
    <PaymentReturnClient
      merchantOrderId={merchantOrderId}
      status={order.status}
      totalPaise={Number(order.total_paise)}
      paid={paid}
      pending={pending}
      reason={status?.reason ?? null}
    />
  );
}

function ReturnShell({ title, body }) {
  return (
    <section className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-gothic text-3xl uppercase tracking-wider text-white">{title}</h1>
      <p className="mt-3 text-sm text-zinc-400">{body}</p>
      <Link
        href="/support"
        className="mt-8 inline-block rounded-full border border-white/10 bg-white/5 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
      >
        Contact Support
      </Link>
    </section>
  );
}
