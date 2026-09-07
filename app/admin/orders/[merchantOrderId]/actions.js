'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { transitionOrderStatus } from '@/lib/orders';
import { getRefundSummary, requestRefund } from '@/lib/refunds';
import { rupeesToPaise, assertPaise } from '@/lib/money';
import { rateLimitAction } from '@/lib/rate-limit';

/**
 * Order actions. Each one re-checks admin -- a Server Action is a public HTTP
 * endpoint with a generated name, not a private function call, so it must be
 * guarded exactly like a Route Handler.
 */

/** Fulfilment is only meaningful once the money is in (or promised, for COD). */
const FULFILLABLE = ['PAID', 'COD_CONFIRMED'];
const CANCELLABLE = ['CREATED', 'PENDING_PAYMENT', 'PAID', 'COD_CONFIRMED'];

export async function fulfilOrder(_prev, formData) {
  const admin = await requireAdmin();

  const limited = rateLimitAction(admin.id, { name: 'fulfil', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  const merchantOrderId = String(formData.get('merchantOrderId') ?? '');
  const tracking = String(formData.get('tracking') ?? '').trim();

  if (!merchantOrderId) return { error: 'Missing order id.' };
  if (!tracking) return { error: 'Enter a tracking number.' };

  const supabase = createServiceClient();
  const { data: order } = await supabase
    .from('orders')
    .select('status')
    .eq('merchant_order_id', merchantOrderId)
    .maybeSingle();

  if (!order) return { error: 'Order not found.' };
  if (!FULFILLABLE.includes(order.status)) {
    return { error: `Cannot fulfil an order that is ${order.status.replace('_', ' ')}.` };
  }

  // Guarded transition: only flips if the status is still what we just read, so
  // two admins clicking at once cannot both "fulfil" it.
  const moved = await transitionOrderStatus(merchantOrderId, order.status, 'FULFILLED', {
    order_note: tracking ? `Tracking: ${tracking}` : undefined,
  });

  if (!moved) return { error: 'The order changed while you were working. Reload and try again.' };

  await audit(admin, 'order.fulfil', {
    targetType: 'order',
    targetId: merchantOrderId,
    detail: { from: order.status, to: 'FULFILLED', tracking },
  });

  revalidatePath(`/admin/orders/${merchantOrderId}`);
  revalidatePath('/admin/orders');
  return { ok: true };
}

export async function cancelOrder(_prev, formData) {
  const admin = await requireAdmin();

  // Cancelling restocks every line, so a loop against this is an inventory
  // problem as well as an order one.
  const limited = rateLimitAction(admin.id, { name: 'cancel', limit: 20, windowMs: 60_000 });
  if (limited) return limited;

  const merchantOrderId = String(formData.get('merchantOrderId') ?? '');
  if (!merchantOrderId) return { error: 'Missing order id.' };

  const supabase = createServiceClient();

  // cancel_order restocks every line and flips the status in one transaction,
  // guarded on the current status so a double-click cannot restock twice.
  const { data, error } = await supabase.rpc('cancel_order', {
    p_merchant_order_id: merchantOrderId,
    p_expected_statuses: CANCELLABLE,
  });

  if (error) {
    console.error('[cancelOrder]', error.message);
    // Surface only the expected "wrong state" case in plain words; anything
    // else is a generic failure rather than a raw Postgres message.
    if (/cannot cancel an order in state/i.test(error.message)) {
      return { error: 'This order can no longer be cancelled.' };
    }
    return { error: 'Could not cancel the order.' };
  }

  await audit(admin, 'order.cancel', {
    targetType: 'order',
    targetId: merchantOrderId,
    detail: { from: data?.previous_status, to: 'CANCELLED', restocked: true },
  });

  revalidatePath(`/admin/orders/${merchantOrderId}`);
  revalidatePath('/admin/orders');
  return { ok: true };
}

/**
 * Refund an order, in full or in part.
 *
 * The amount cap is enforced in SQL under a row lock (request_refund, migration
 * 0011), not here: two admins clicking at the same moment would both pass a
 * check written in JavaScript. The validation below exists to give a good
 * message before a round trip, not to be the guard.
 *
 * A refund is asynchronous. Success here means PhonePe accepted the request,
 * not that the money has landed -- the outcome arrives by webhook.
 */
export async function refundOrder(_prev, formData) {
  const admin = await requireAdmin();

  // Tightest limit in the panel, because this is the action that moves money
  // out. A legitimate admin issuing refunds by hand will not approach ten in a
  // minute; a script driving a borrowed session would.
  const limited = rateLimitAction(admin.id, { name: 'refund', limit: 10, windowMs: 60_000 });
  if (limited) return limited;

  const merchantOrderId = String(formData.get('merchantOrderId') ?? '').trim();
  if (!merchantOrderId) return { error: 'Missing order id.' };

  const reason = String(formData.get('reason') ?? '').trim().slice(0, 500);

  const summary = await getRefundSummary(merchantOrderId);
  if (!summary) return { error: 'That order no longer exists.' };
  if (!summary.refundable) return { error: summary.reason };

  // Blank means "refund everything that is left", which is the common case and
  // saves the admin retyping a figure the page already shows.
  const raw = String(formData.get('amount') ?? '').trim();

  let amountPaise;
  if (raw === '') {
    amountPaise = summary.remainingPaise;
  } else {
    const rupees = Number(raw);
    if (!Number.isFinite(rupees) || rupees <= 0) {
      return { error: 'Enter a positive amount, or leave it blank to refund the rest.' };
    }
    try {
      amountPaise = assertPaise(rupeesToPaise(rupees), 'Refund amount');
    } catch {
      return { error: 'That is not a valid amount.' };
    }
  }

  if (amountPaise <= 0) return { error: 'There is nothing left to refund on this order.' };
  if (amountPaise > summary.remainingPaise) {
    return { error: 'That is more than the amount left to refund on this order.' };
  }

  const result = await requestRefund({ merchantOrderId, amountPaise, reason, actor: admin });

  // Audited whether or not it succeeded: a refund that reached the gateway but
  // whose confirmation was lost is exactly the event an audit log exists for.
  await audit(admin, result.ok ? 'order.refund' : 'order.refund.failed', {
    targetType: 'order',
    targetId: merchantOrderId,
    detail: {
      amount_paise: amountPaise,
      reason,
      merchant_refund_id: result.merchantRefundId ?? null,
      state: result.state ?? null,
      error: result.ok ? null : result.error,
    },
  });

  revalidatePath(`/admin/orders/${merchantOrderId}`);
  revalidatePath('/admin/orders');

  if (!result.ok) {
    return { error: result.error, pending: result.pending ?? false };
  }

  return {
    ok: true,
    state: result.state,
    message:
      result.state === 'COMPLETED'
        ? 'Refunded.'
        : 'Refund requested. The gateway is processing it; this page will show it as completed once confirmed.',
  };
}
