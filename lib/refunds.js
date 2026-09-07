import 'server-only';

import { randomUUID } from 'node:crypto';

import { createServiceClient } from './supabase/server';
import { createRefund, getRefundStatus } from './phonepe/client';

/**
 * Refunds.
 *
 * The order of operations is the whole design, and it is deliberately the
 * cautious one:
 *
 *   1. Record the refund locally as PENDING, inside a database function that
 *      locks the order and re-checks the amount cap.
 *   2. Only then call PhonePe.
 *   3. Apply whatever PhonePe says.
 *
 * Recording first means a request that times out mid-flight leaves a PENDING
 * row we can reconcile against the gateway, rather than a refund that may or
 * may not have happened and no evidence either way. The reverse order -- call
 * first, record on success -- loses money silently whenever the response is
 * lost, which is exactly when it matters.
 *
 * The amount cap is enforced in SQL (request_refund, migration 0011) rather
 * than here. Two admins clicking at the same moment both read "nothing refunded
 * yet" if the check is written in JavaScript; the database serialises them.
 */

/** merchantRefundId: same character class as merchantOrderId, PhonePe's rule. */
function newMerchantRefundId() {
  return `SLYREF_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
}

/** COD orders never went through the gateway, so there is nothing to reverse. */
export const REFUNDABLE_METHODS = ['PHONEPE'];

/** Statuses where money has actually been captured. */
export const REFUNDABLE_STATUSES = ['PAID', 'FULFILLED', 'REFUNDED'];

/**
 * What is left to refund on an order, and why it might be nothing.
 *
 * Returns { order, refunds, refundedPaise, pendingPaise, remainingPaise,
 * refundable, reason }.
 */
export async function getRefundSummary(merchantOrderId) {
  const supabase = createServiceClient();

  const { data: order, error } = await supabase
    .from('orders')
    .select('id, merchant_order_id, status, payment_method, total_paise')
    .eq('merchant_order_id', merchantOrderId)
    .maybeSingle();

  if (error) throw new Error(`getRefundSummary: ${error.message}`);
  if (!order) return null;

  const { data: refunds, error: refundError } = await supabase
    .from('refunds')
    .select('id, merchant_refund_id, provider_refund_id, state, amount_paise, reason, actor_email, created_at')
    .eq('order_id', order.id)
    .order('created_at', { ascending: false });

  if (refundError) throw new Error(`getRefundSummary refunds: ${refundError.message}`);

  const rows = refunds ?? [];
  const sum = (states) =>
    rows.filter((r) => states.includes(r.state)).reduce((n, r) => n + Number(r.amount_paise), 0);

  const refundedPaise = sum(['COMPLETED']);
  const pendingPaise = sum(['PENDING']);
  // Pending counts against what may still be requested: it is money already
  // promised, even though it has not landed.
  const remainingPaise = Number(order.total_paise) - refundedPaise - pendingPaise;

  let reason = null;
  if (!REFUNDABLE_METHODS.includes(order.payment_method)) {
    reason = 'This order was paid by cash on delivery, so there is nothing to refund through the gateway.';
  } else if (!REFUNDABLE_STATUSES.includes(order.status)) {
    reason = `An order that is ${order.status.replace('_', ' ').toLowerCase()} was never charged. Cancel it instead.`;
  } else if (remainingPaise <= 0) {
    reason = 'This order has been fully refunded.';
  }

  return {
    order,
    refunds: rows,
    refundedPaise,
    pendingPaise,
    remainingPaise: Math.max(0, remainingPaise),
    refundable: reason === null,
    reason,
  };
}

/**
 * Request a refund. Returns { ok, refund, state } or { ok: false, error }.
 *
 * `amountPaise` must be a positive integer no greater than what remains. The
 * cap is re-checked under a row lock inside request_refund; the check in the
 * caller is for a good error message, not for correctness.
 */
export async function requestRefund({
  merchantOrderId,
  amountPaise,
  reason = '',
  actor,
}) {
  const supabase = createServiceClient();
  const merchantRefundId = newMerchantRefundId();

  // Step 1: claim the amount locally, under a lock.
  const { data: refundRow, error: claimError } = await supabase.rpc('request_refund', {
    p_merchant_order_id: merchantOrderId,
    p_merchant_refund_id: merchantRefundId,
    p_amount_paise: amountPaise,
    p_actor_id: actor?.id ?? null,
    p_actor_email: actor?.email ?? null,
    p_reason: reason,
  });

  if (claimError) {
    const message = claimError.message ?? '';
    // Translate the function's own RAISEs into sentences an admin can act on.
    // Anything else is a genuine fault and stays generic.
    if (/exceeds the .* remaining/i.test(message)) {
      return { ok: false, error: 'That is more than the amount left to refund on this order.' };
    }
    if (/cannot refund an order in state/i.test(message)) {
      return { ok: false, error: 'This order cannot be refunded in its current state.' };
    }
    if (/not found/i.test(message)) {
      return { ok: false, error: 'That order no longer exists.' };
    }
    console.error('[requestRefund.claim]', message);
    return { ok: false, error: 'Could not start the refund. Please try again.' };
  }

  // Step 2: ask the gateway. From here on the local row exists, so a failure
  // leaves evidence rather than a silent gap.
  let gateway;
  try {
    gateway = await createRefund({
      merchantRefundId,
      originalMerchantOrderId: merchantOrderId,
      amountPaise,
    });
  } catch (err) {
    console.error('[requestRefund.gateway]', err?.message ?? err);
    // Deliberately NOT marked FAILED. The request may well have reached
    // PhonePe and been accepted -- a timeout tells us nothing about what
    // happened at the other end. It stays PENDING for reconcileRefund to
    // resolve against the gateway's own record.
    return {
      ok: false,
      pending: true,
      merchantRefundId,
      error:
        'The refund was recorded but the payment gateway did not confirm it. ' +
        'It will be reconciled automatically — do not retry yet.',
    };
  }

  // Step 3: apply what they said. A gateway that answers COMPLETED immediately
  // is unusual but legal; PENDING is the normal path.
  if (gateway.state === 'FAILED') {
    await settleRefund({ merchantRefundId, state: 'FAILED', raw: gateway });
    return { ok: false, error: 'The payment gateway refused the refund.' };
  }

  if (gateway.state === 'COMPLETED' || gateway.state === 'CONFIRMED') {
    // The amount the gateway confirms must be the amount we claimed. If PhonePe
    // refunds ₹500 against a ₹1000 request and we record ₹1000 as COMPLETED,
    // the ledger says more went back than did -- and the difference is silently
    // written off against the order's remaining refundable balance.
    //
    // Left PENDING rather than marked COMPLETED or FAILED, because neither is
    // true: some money moved, and a human has to decide what happened. Same
    // reasoning as the amount check in settleOrder (lib/payments.js).
    const confirmed = Number(gateway.amountPaise);
    if (Number.isFinite(confirmed) && confirmed !== amountPaise) {
      console.error(
        `[requestRefund] amount mismatch on ${merchantRefundId}: ` +
          `requested ${amountPaise}, gateway confirmed ${confirmed}. Left pending.`,
      );
      return {
        ok: false,
        pending: true,
        merchantRefundId,
        error:
          `The gateway confirmed a different amount (₹${(confirmed / 100).toFixed(2)}) ` +
          `than the ₹${(amountPaise / 100).toFixed(2)} requested. The refund is on hold — ` +
          'check the PhonePe dashboard before retrying.',
      };
    }

    await settleRefund({
      merchantRefundId,
      state: 'COMPLETED',
      providerRefundId: gateway.refundId,
      raw: gateway,
    });
    return { ok: true, merchantRefundId, state: 'COMPLETED', refund: refundRow };
  }

  // PENDING: record the provider's id so a later webhook can be tied to it.
  if (gateway.refundId) {
    await supabase
      .from('refunds')
      .update({ provider_refund_id: gateway.refundId })
      .eq('merchant_refund_id', merchantRefundId);
  }

  return { ok: true, merchantRefundId, state: 'PENDING', refund: refundRow };
}

/**
 * Apply a refund outcome. Idempotent -- only a PENDING refund moves, so a
 * redelivered webhook is a no-op.
 *
 * Returns true if this call moved the refund.
 */
export async function settleRefund({ merchantRefundId, state, providerRefundId = null, raw = null }) {
  const supabase = createServiceClient();

  const { data, error } = await supabase.rpc('settle_refund', {
    p_merchant_refund_id: merchantRefundId,
    p_state: state,
    p_provider_refund_id: providerRefundId,
    p_raw: raw ?? null,
  });

  if (error) {
    console.error('[settleRefund]', error.message);
    return false;
  }
  return Boolean(data);
}

/**
 * Ask PhonePe what happened to a refund and apply it.
 *
 * The recovery path for step 2 above: a refund left PENDING because the create
 * call timed out is resolved here, against the gateway's own record rather than
 * a guess.
 */
export async function reconcileRefund(merchantRefundId) {
  const status = await getRefundStatus(merchantRefundId);
  if (!status) return { settled: false, reason: 'unknown_at_gateway' };

  if (status.state === 'COMPLETED' || status.state === 'CONFIRMED') {
    // Same amount check as requestRefund, and for the same reason: this is the
    // path a webhook takes, so it is the one a forged or mistaken event would
    // arrive on. Our row's amount is the claim; the gateway's is the fact.
    const supabase = createServiceClient();
    const { data: row } = await supabase
      .from('refunds')
      .select('amount_paise')
      .eq('merchant_refund_id', merchantRefundId)
      .maybeSingle();

    const claimed = Number(row?.amount_paise);
    const confirmed = Number(status.amountPaise);

    if (Number.isFinite(claimed) && Number.isFinite(confirmed) && claimed !== confirmed) {
      console.error(
        `[reconcileRefund] amount mismatch on ${merchantRefundId}: ` +
          `recorded ${claimed}, gateway reports ${confirmed}. Not settling.`,
      );
      return { settled: false, state: status.state, reason: 'amount_mismatch' };
    }

    const moved = await settleRefund({
      merchantRefundId,
      state: 'COMPLETED',
      providerRefundId: status.refundId,
      raw: status,
    });
    return { settled: moved, state: 'COMPLETED' };
  }

  if (status.state === 'FAILED') {
    const moved = await settleRefund({ merchantRefundId, state: 'FAILED', raw: status });
    return { settled: moved, state: 'FAILED' };
  }

  return { settled: false, state: status.state, reason: 'still_pending' };
}

/**
 * Every refund still awaiting an outcome, oldest first.
 *
 * A refund left PENDING is money that may or may not have moved, so these are
 * the rows a sweep should reconcile against the gateway. The webhook resolves
 * the common case by merchantRefundId; this covers the one where the callback
 * never arrived at all.
 */
export async function listPendingRefunds({ olderThanMinutes = 15 } = {}) {
  const supabase = createServiceClient();
  const cutoff = new Date(Date.now() - olderThanMinutes * 60_000).toISOString();

  const { data, error } = await supabase
    .from('refunds')
    .select('merchant_refund_id, amount_paise, created_at')
    .eq('state', 'PENDING')
    .lte('created_at', cutoff)
    .order('created_at', { ascending: true })
    .limit(100);

  if (error) throw new Error(`listPendingRefunds: ${error.message}`);
  return data ?? [];
}
