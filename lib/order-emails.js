import 'server-only';

import { createServiceClient } from './supabase/server';
import { sendEmail, adminEmail } from './email';
import { getSiteContent } from './settings';
import { absoluteUrl } from './site-url';
import { formatPrice } from '@/utils/format';

/**
 * Customer confirmation + admin new-order alert. Call once, right after the
 * order's transition to COD_CONFIRMED or PAID wins. Never throws.
 */
export async function sendOrderPlacedEmails(merchantOrderId) {
  try {
    const { data: o } = await createServiceClient()
      .from('orders')
      .select('email, phone, payment_method, total_paise, shipping_address, order_items ( name_snapshot, size_snapshot, qty, price_paise_snapshot )')
      .eq('merchant_order_id', merchantOrderId)
      .maybeSingle();
    if (!o) return;

    const lines = (o.order_items ?? [])
      .map((i) => `- ${i.name_snapshot}${i.size_snapshot ? ` (${i.size_snapshot})` : ''} x ${i.qty}  ${formatPrice(Number(i.price_paise_snapshot) * i.qty)}`)
      .join('\n');
    const total = formatPrice(Number(o.total_paise));
    const pay = o.payment_method === 'COD' ? 'Cash on Delivery' : 'Paid online';
    const trackUrl = absoluteUrl(`/track?id=${encodeURIComponent(merchantOrderId)}`);
    const { orderSuccessMessage } = await getSiteContent();
    const a = o.shipping_address ?? {};

    await Promise.all([
      sendEmail({
        to: o.email,
        subject: `Order confirmed: ${merchantOrderId}`,
        text: `${orderSuccessMessage}\n\nOrder: ${merchantOrderId}\n${lines}\n\nTotal: ${total} (${pay})\n\nTrack your order: ${trackUrl}`,
      }),
      sendEmail({
        to: adminEmail(),
        subject: `New order ${merchantOrderId} - ${total} (${pay})`,
        text: `${lines}\n\nTotal: ${total} (${pay})\nCustomer: ${a.name ?? ''} ${o.email} ${o.phone}\nShip to: ${[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(', ')}\n\n${absoluteUrl(`/admin/orders/${merchantOrderId}`)}`,
      }),
    ]);
  } catch (err) {
    console.error('[order-emails] placed:', err?.message ?? err);
  }
}

/** Shipping notification with courier tracking details. Never throws. */
export async function sendShippedEmail(email, merchantOrderId, { courier_name, tracking_number, tracking_url }) {
  try {
    await sendEmail({
      to: email,
      subject: `Your order ${merchantOrderId} has shipped`,
      text:
        `Your order is on its way!\n\nCourier: ${courier_name}\nTracking number: ${tracking_number}\n` +
        (tracking_url ? `Track it here: ${tracking_url}\n` : '') +
        `\nOrder details: ${absoluteUrl(`/track?id=${encodeURIComponent(merchantOrderId)}`)}`,
    });
  } catch (err) {
    console.error('[order-emails] shipped:', err?.message ?? err);
  }
}

/** Tell the customer their order was cancelled. Never throws. */
export async function sendCancelledEmail(merchantOrderId) {
  try {
    const { data: o } = await createServiceClient()
      .from('orders')
      .select('email, payment_method')
      .eq('merchant_order_id', merchantOrderId)
      .maybeSingle();
    if (!o) return;
    const { contactEmail } = await getSiteContent();
    await sendEmail({
      to: o.email,
      subject: `Order ${merchantOrderId} cancelled`,
      text:
        `Your order ${merchantOrderId} has been cancelled.` +
        (o.payment_method === 'PHONEPE' ? ' If you were charged, the refund will be issued to your original payment method.' : '') +
        `\n\nQuestions? Reply to ${contactEmail}.`,
    });
  } catch (err) {
    console.error('[order-emails] cancelled:', err?.message ?? err);
  }
}
