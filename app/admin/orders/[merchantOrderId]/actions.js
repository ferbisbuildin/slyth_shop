'use server';

import { revalidatePath } from 'next/cache';

import { requireAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { transitionOrderStatus } from '@/lib/orders';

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
