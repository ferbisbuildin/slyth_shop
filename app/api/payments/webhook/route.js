import { NextResponse } from 'next/server';

import { verifyWebhookAuth, parseWebhook } from '@/lib/phonepe/webhook';
import { reconcileOrder } from '@/lib/payments';
import { reconcileRefund } from '@/lib/refunds';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/payments/webhook — PhonePe's server-to-server callback.
 *
 * PhonePe authenticates itself with `Authorization: sha256("user:pass")` using
 * credentials registered in their dashboard. That header authenticates the
 * *sender*, not the *message*: there is no signature over the body, so anyone
 * who learns the credentials can forge any payload. Two consequences shape this
 * handler:
 *
 *   1. The amount in the body is never trusted as authorisation. settleOrder
 *      compares it against orders.total_paise and refuses to mark an order PAID
 *      on a mismatch.
 *   2. For a COMPLETED event we re-ask PhonePe directly (reconcileOrder) rather
 *      than believing the body. The webhook tells us *when* to look; the Order
 *      Status API tells us *what is true*.
 *
 * Delivery is at-least-once, so this must be idempotent. It is: settleOrder's
 * status transitions carry a WHERE guard and the payments table has a unique
 * index on (provider, provider_txn_id).
 *
 * Always returns 200 for a payload we understood, even when the order is
 * unknown or already settled. A non-2xx makes PhonePe retry, and retrying will
 * not fix either of those.
 */
export async function POST(request) {
  // Read the body as text first: it is needed verbatim for logging a
  // malformed payload, and json() would throw before we could.
  const raw = await request.text();

  if (!verifyWebhookAuth(request.headers.get('authorization'))) {
    // Deliberately terse. An attacker probing the endpoint learns nothing about
    // whether the credentials exist, are misconfigured, or merely mismatched.
    console.warn('[webhook] rejected: bad or missing Authorization header');
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    console.error('[webhook] body is not JSON:', raw.slice(0, 200));
    return NextResponse.json({ error: 'invalid json' }, { status: 400 });
  }

  let parsed;
  try {
    parsed = parseWebhook(body);
  } catch (err) {
    console.error('[webhook] unparseable payload:', err?.message ?? err);
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 });
  }

  // Refund events resolve a refund the admin panel started, which is why they
  // are keyed by our own merchantRefundId: it is the id we generated, stored,
  // and sent as the idempotency key.
  //
  // As with order events, the body is a hint rather than a fact -- the same
  // credentials that authenticate a real callback would authenticate a forged
  // one. reconcileRefund ignores the payload's state and asks PhonePe what
  // actually happened, so a fabricated `pg.refund.completed` settles nothing.
  if (parsed.isRefundEvent) {
    if (!parsed.merchantRefundId) {
      // Nothing to key on. Acknowledged rather than retried: a redelivery would
      // arrive just as anonymous.
      console.warn('[webhook] refund event without merchantRefundId:', parsed.event);
      return NextResponse.json({ ok: true, ignored: 'refund_without_id' });
    }

    try {
      const result = await reconcileRefund(parsed.merchantRefundId);
      return NextResponse.json({ ok: true, refund: result });
    } catch (err) {
      console.error('[webhook] refund reconcile failed:', err?.message ?? err);
      // 500 so PhonePe retries: unlike an unknown order, this may be transient.
      return NextResponse.json({ error: 'refund reconcile failed' }, { status: 500 });
    }
  }

  if (!parsed.isOrderEvent) {
    return NextResponse.json({ ok: true, ignored: parsed.event });
  }

  if (!parsed.merchantOrderId) {
    return NextResponse.json({ error: 'missing merchantOrderId' }, { status: 400 });
  }

  try {
    // Every order event is confirmed against the Order Status API rather than
    // believed from the body -- including FAILED.
    //
    // Verifying only COMPLETED would invert the risk. FAILED is the
    // *destructive* outcome: it restocks the order. Anyone holding the webhook
    // credentials could POST a fabricated `checkout.order.failed` for an order
    // the customer genuinely paid and, while it sat in PENDING_PAYMENT, have it
    // marked FAILED with its stock returned -- money taken, order dead.
    //
    // reconcileOrder ignores the body entirely and applies whatever PhonePe
    // reports, so a forged event of either kind settles nothing.
    const result = await reconcileOrder(parsed.merchantOrderId);

    // 200 regardless of `settled`: "already settled" and "unknown order" are
    // both final answers, and a retry cannot improve them.
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    // A genuine server-side failure. Return 500 so PhonePe retries -- this is
    // the one case where a retry is the right outcome.
    console.error(`[webhook] settle failed for ${parsed.merchantOrderId}:`, err?.message ?? err);
    return NextResponse.json({ error: 'settlement failed' }, { status: 500 });
  }
}

/** PhonePe probes some endpoints with GET. Answer without doing anything. */
export function GET() {
  return NextResponse.json({ status: 'ok' });
}
