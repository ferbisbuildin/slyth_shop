import 'server-only';

import { createServiceClient } from './supabase/server';
import { getOrderStatus } from './phonepe/client';
import { transitionOrderStatus } from './orders';
import { sendOrderPlacedEmails } from './order-emails';

/**
 * The single place a PhonePe outcome is applied to an order.
 *
 * Three different callers can learn that a payment succeeded -- the webhook,
 * the browser returning to our redirectUrl, and an admin poking a stuck order.
 * They can arrive in any order, more than once, and concurrently. If each one
 * wrote its own UPDATE, a replayed webhook could credit an order twice, or a
 * late FAILED callback could overwrite a PAID order.
 *
 * So every one of them funnels through `settleOrder` below, and settlement is
 * built on two guards:
 *
 *   1. `transitionOrderStatus(id, from, to)` carries a `WHERE status = from`.
 *      Exactly one caller wins the race; the others update zero rows and are
 *      told so. That makes settlement idempotent.
 *   2. The `payments (provider, provider_txn_id)` unique index means a repeated
 *      delivery of the same transaction fails the insert rather than recording
 *      a second payment.
 *
 * The amount is re-checked against the order before anything is marked PAID. A
 * webhook body is authenticated by a shared credential, not signed per-message
 * (see lib/phonepe/webhook.js), so its `amount` is a claim, not a fact. An
 * order is only ever settled for the amount the database says it costs.
 */

/** Statuses from which a payment outcome may still be applied. */
const SETTLEABLE = ['CREATED', 'PENDING_PAYMENT'];

/**
 * Record the payment row for an attempt. Safe to call repeatedly: a duplicate
 * transaction id hits the unique index and is swallowed.
 *
 * Returns true if this call inserted the row, false if it was already there.
 */
async function recordPayment({ orderId, phonepeOrderId, transactionId, state, amountPaise, raw }) {
  const supabase = createServiceClient();

  // The unique index on (provider, provider_txn_id) is PARTIAL -- it only
  // applies `where provider_txn_id is not null`. PhonePe's paymentDetails array
  // is empty for a PENDING order and often on a first FAILED callback, so
  // transactionId is null exactly when redelivery is most likely, and the index
  // constrains nothing. Without this check, five retries of the same
  // transaction-less event insert five identical payment rows.
  if (!transactionId) {
    const { data: existing } = await supabase
      .from('payments')
      .select('id')
      .eq('order_id', orderId)
      .eq('state', state)
      .is('provider_txn_id', null)
      .maybeSingle();

    if (existing) return false;
  }

  const { error } = await supabase.from('payments').insert({
    order_id: orderId,
    provider: 'PHONEPE',
    provider_order_id: phonepeOrderId ?? null,
    provider_txn_id: transactionId ?? null,
    state,
    // Never let a non-numeric amount become a recorded 0: `Number('12,500')` is
    // NaN, and `NaN || 0` would file a real charge as costing nothing.
    amount_paise: Number.isFinite(Number(amountPaise)) ? Number(amountPaise) : 0,
    raw_payload: raw ?? null,
  });

  if (error) {
    // 23505 = unique_violation on (provider, provider_txn_id): this transaction
    // was already recorded, which is the expected outcome of a webhook
    // redelivery. Match the constraint by name so an unrelated future unique
    // index cannot be silently swallowed as "already recorded".
    if (error.code === '23505' && /payments_provider_txn_uniq/.test(error.message ?? '')) {
      return false;
    }
    throw new Error(`recordPayment: ${error.message}`);
  }
  return true;
}

/**
 * Apply a gateway outcome to an order, idempotently.
 *
 * `state` is PhonePe's: COMPLETED | FAILED | PENDING.
 *
 * Never trusts `amountPaise` from the caller as authorisation. It is compared
 * against `orders.total_paise`, and a mismatch refuses to mark the order PAID:
 * an underpayment must not ship goods, and an overpayment is a refund case a
 * human has to look at, not something to silently accept.
 *
 * Returns { settled, status, reason } -- `settled` true only when this call is
 * the one that moved the order.
 */
export async function settleOrder({
  merchantOrderId,
  state,
  amountPaise,
  phonepeOrderId,
  transactionId,
  raw,
}) {
  const supabase = createServiceClient();

  const { data: order, error } = await supabase
    .from('orders')
    .select('id, status, total_paise, phonepe_order_id, payment_method')
    .eq('merchant_order_id', merchantOrderId)
    .maybeSingle();

  if (error) throw new Error(`settleOrder: ${error.message}`);
  if (!order) return { settled: false, status: null, reason: 'unknown_order' };

  // A gateway outcome has no business touching a cash-on-delivery order. A
  // confirmed COD order is already outside SETTLEABLE, but one that failed to
  // transition would still be sitting at CREATED, and a webhook naming its id
  // must not be able to mark it PAID.
  if (order.payment_method !== 'PHONEPE') {
    return { settled: false, status: order.status, reason: 'not_a_gateway_order' };
  }

  // Already in a terminal state. A late or replayed callback lands here and is
  // correctly a no-op -- this is the common case for webhook redelivery.
  if (!SETTLEABLE.includes(order.status)) {
    return { settled: false, status: order.status, reason: 'already_settled' };
  }

  if (state === 'PENDING') {
    await transitionOrderStatus(merchantOrderId, 'CREATED', 'PENDING_PAYMENT', {
      ...(phonepeOrderId ? { phonepe_order_id: phonepeOrderId } : {}),
    });
    return { settled: false, status: 'PENDING_PAYMENT', reason: 'pending' };
  }

  if (state === 'COMPLETED') {
    // The amount check, and it is mandatory.
    //
    // `Number()` on both sides deliberately: supabase-js can return a bigint
    // column as a string ("189900"), and "189900" !== 189900 would make every
    // settlement look like a mismatch.
    //
    // An absent or unparseable amount is refused rather than waved through. It
    // was previously treated as "fine, some callers only know the state", which
    // meant a forged webhook omitting `amount` entirely settled the order as
    // PAID with no verification at all -- the exact hole the check exists to
    // close. Every real caller has the amount: the webhook parses it from the
    // payload, and reconcileOrder reads it from the Order Status API.
    const claimed = Number(amountPaise);
    const owed = Number(order.total_paise);

    if (!Number.isFinite(claimed) || claimed !== owed) {
      await recordPayment({
        orderId: order.id,
        phonepeOrderId,
        transactionId,
        state: 'FAILED',
        amountPaise: Number.isFinite(claimed) ? claimed : 0,
        raw,
      }).catch(() => {});

      console.error(
        `[settleOrder] amount mismatch on ${merchantOrderId}: ` +
          `gateway said ${amountPaise}, order is ${owed}. Not marking PAID.`,
      );
      return { settled: false, status: order.status, reason: 'amount_mismatch' };
    }

    await recordPayment({
      orderId: order.id,
      phonepeOrderId,
      transactionId,
      state: 'COMPLETED',
      amountPaise: Number(order.total_paise),
      raw,
    });

    // Whichever of the webhook / redirect poll arrives first wins this.
    const moved =
      (await transitionOrderStatus(merchantOrderId, 'PENDING_PAYMENT', 'PAID', {
        ...(phonepeOrderId ? { phonepe_order_id: phonepeOrderId } : {}),
      })) ||
      (await transitionOrderStatus(merchantOrderId, 'CREATED', 'PAID', {
        ...(phonepeOrderId ? { phonepe_order_id: phonepeOrderId } : {}),
      }));

    if (moved) {
      // Only the caller whose transition won gets here, so this sends once.
      await sendOrderPlacedEmails(merchantOrderId);
      return { settled: true, status: 'PAID', reason: 'paid' };
    }

    // Both transitions matched zero rows, so something else moved this order
    // between the SETTLEABLE check above and here. Reporting a hardcoded 'PAID'
    // would claim a payment that may not have landed: a concurrent FAILED
    // callback could have moved it to FAILED and restocked it. Read the row
    // back and report what is actually true.
    const { data: after } = await supabase
      .from('orders')
      .select('status')
      .eq('merchant_order_id', merchantOrderId)
      .maybeSingle();

    if (after?.status && after.status !== 'PAID') {
      // A confirmed payment against an order that is not PAID needs a human:
      // money has moved and the order does not reflect it.
      console.error(
        `[settleOrder] ${merchantOrderId}: gateway confirms payment of ${owed} ` +
          `but the order is ${after.status}. Manual reconciliation required.`,
      );
      return { settled: false, status: after.status, reason: 'conflict' };
    }

    return { settled: false, status: 'PAID', reason: 'already_paid' };
  }

  if (state === 'FAILED') {
    await recordPayment({
      orderId: order.id,
      phonepeOrderId,
      transactionId,
      state: 'FAILED',
      // recordPayment sanitises this; passed through as-is so a genuine 0 and
      // an unparseable value are not conflated here.
      amountPaise,
      raw,
    });

    const moved =
      (await transitionOrderStatus(merchantOrderId, 'PENDING_PAYMENT', 'FAILED')) ||
      (await transitionOrderStatus(merchantOrderId, 'CREATED', 'FAILED'));

    // Stock was decremented when the order was created. A failed payment must
    // give it back, or a customer who abandons a payment silently burns
    // inventory that no one ever bought.
    if (moved) await restockOrder(order.id);

    return { settled: moved, status: 'FAILED', reason: 'failed' };
  }

  return { settled: false, status: order.status, reason: `unknown_state:${state}` };
}

/**
 * Return an order's items to stock. Called when a payment fails or expires.
 *
 * Guarded by `restocked_at` on the order: the column is set in the same RPC
 * that adds the stock back, so a double call adds nothing the second time.
 */
export async function restockOrder(orderId) {
  const supabase = createServiceClient();
  const { error } = await supabase.rpc('restock_order', { p_order_id: orderId });
  if (error) {
    // Log rather than throw: the payment outcome is already recorded, and
    // failing the webhook here would make PhonePe retry a settled order.
    console.error(`[restockOrder] ${orderId}: ${error.message}`);
    return false;
  }
  return true;
}

/**
 * Ask PhonePe what actually happened and apply it.
 *
 * This is the authoritative path. The browser landing on our redirect URL
 * proves nothing -- anyone can type that URL -- so the return page calls this
 * rather than believing a query parameter.
 */
export async function reconcileOrder(merchantOrderId) {
  const status = await getOrderStatus(merchantOrderId);
  if (!status) return { settled: false, status: null, reason: 'unknown_at_gateway' };

  const latest = status.paymentDetails?.[status.paymentDetails.length - 1] ?? null;

  return settleOrder({
    merchantOrderId,
    state: status.state,
    amountPaise: status.amountPaise,
    phonepeOrderId: status.phonepeOrderId,
    transactionId: latest?.transactionId ?? null,
    raw: status,
  });
}
