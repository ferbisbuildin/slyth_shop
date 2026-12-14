'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { transitionOrderStatus } from '@/lib/orders';
import { sendShippedEmail, sendCancelledEmail } from '@/lib/order-emails';

/**
 * Order actions. Each one re-checks admin -- a Server Action is a public HTTP
 * endpoint with a generated name, not a private function call, so it must be
 * guarded exactly like a Route Handler.
 */

/** Fulfilment is only meaningful once the money is in (or promised, for COD). */
const FULFILLABLE = ['PAID', 'COD_CONFIRMED'];
const CANCELLABLE = ['CREATED', 'PENDING_PAYMENT', 'PAID', 'COD_CONFIRMED'];

/** Courier fields from the form, validated. Returns { error } or { value }. */
function readTracking(formData) {
  const courier = String(formData.get('courier') ?? '').trim();
  const tracking = String(formData.get('tracking') ?? '').trim();
  const url = String(formData.get('trackingUrl') ?? '').trim();
  if (!courier || courier.length > 80) return { error: 'Enter the courier name.' };
  if (!tracking || tracking.length > 80) return { error: 'Enter a tracking number.' };
  if (url && (!/^https?:\/\//i.test(url) || url.length > 500)) {
    return { error: 'Tracking link must start with http:// or https://' };
  }
  return { value: { courier_name: courier, tracking_number: tracking, tracking_url: url || null } };
}

export async function fulfilOrder(_prev, formData) {
  const admin = await requireAdmin();

  const merchantOrderId = String(formData.get('merchantOrderId') ?? '');
  if (!merchantOrderId) return { error: 'Missing order id.' };
  const parsed = readTracking(formData);
  if (parsed.error) return parsed;

  const supabase = createServiceClient();
  const { data: order } = await supabase
    .from('orders')
    .select('status, email')
    .eq('merchant_order_id', merchantOrderId)
    .maybeSingle();

  if (!order) return { error: 'Order not found.' };

  // Already shipped: just correct the tracking details.
  if (order.status === 'FULFILLED') {
    const { error } = await supabase
      .from('orders')
      .update(parsed.value)
      .eq('merchant_order_id', merchantOrderId);
    if (error) {
      console.error('[fulfilOrder] update tracking', error.message);
      return { error: 'Could not update tracking.' };
    }
    await audit(admin, 'order.tracking_update', { targetType: 'order', targetId: merchantOrderId, detail: parsed.value });
    revalidatePath(`/admin/orders/${merchantOrderId}`);
    return { ok: true };
  }

  if (!FULFILLABLE.includes(order.status)) {
    return { error: `Cannot fulfil an order that is ${order.status.replace('_', ' ')}.` };
  }

  // Guarded transition: only flips if the status is still what we just read, so
  // two admins clicking at once cannot both "fulfil" it. Tracking goes in its
  // own columns -- it used to overwrite the customer's order note.
  const moved = await transitionOrderStatus(merchantOrderId, order.status, 'FULFILLED', {
    ...parsed.value,
    shipped_at: new Date().toISOString(),
  });

  if (!moved) return { error: 'The order changed while you were working. Reload and try again.' };

  await audit(admin, 'order.fulfil', {
    targetType: 'order',
    targetId: merchantOrderId,
    detail: { from: order.status, to: 'FULFILLED', ...parsed.value },
  });

  await sendShippedEmail(order.email, merchantOrderId, parsed.value);

  revalidatePath(`/admin/orders/${merchantOrderId}`);
  revalidatePath('/admin/orders');
  return { ok: true };
}

export async function cancelOrder(_prev, formData) {
  const admin = await requireAdmin();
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

  await sendCancelledEmail(merchantOrderId);

  revalidatePath(`/admin/orders/${merchantOrderId}`);
  revalidatePath('/admin/orders');
  return { ok: true };
}
