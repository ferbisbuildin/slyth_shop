import 'server-only';

import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * PhonePe webhook verification.
 *
 * PhonePe sends `Authorization: <hex sha256 of "username:password">`, using
 * credentials you choose in their dashboard when registering the webhook URL.
 *
 * It is **not** HMAC over the request body, and it is **not** HTTP Basic auth,
 * despite what several widely-copied blog posts say. There is no signature over
 * the payload at all, which has a consequence worth stating plainly: a valid
 * header authenticates the *sender*, not the *message*. Anyone who learns the
 * credentials can forge any payload. So the handler must still confirm the
 * order state against the Order Status API before shipping anything expensive,
 * and must never trust an amount that arrives only in a webhook.
 *
 * Docs (verified 2026-07-09):
 *   https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration/api-reference/webhook
 */

/** Events PhonePe delivers to a Standard Checkout webhook. */
export const EVENTS = {
  ORDER_COMPLETED: 'checkout.order.completed',
  ORDER_FAILED: 'checkout.order.failed',
  REFUND_COMPLETED: 'pg.refund.completed',
  REFUND_FAILED: 'pg.refund.failed',
};

/** The expected Authorization header value, given the configured credentials. */
export function expectedAuthorization(username, password) {
  return createHash('sha256').update(`${username}:${password}`).digest('hex');
}

/**
 * Compare two hex digests without leaking their contents through timing.
 *
 * Hash both sides to a fixed width first. `timingSafeEqual` throws on a length
 * mismatch, and that throw is itself a timing signal: an attacker learns the
 * length of the secret. Hashing makes the lengths always equal.
 */
function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length === 0 || b.length === 0) return false;
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * Verify the Authorization header of an incoming webhook.
 *
 * Strict: only `SHA256("username:password")` (hex, case-insensitive) is valid.
 * Accepting `SHA256(user)` alone, `SHA256(pass)` alone, or the raw strings
 * would let an attacker who learns one credential forge any payload, so those
 * are explicitly rejected.
 *
 * Fails closed: unset, empty, or whitespace-only credentials return false
 * rather than degrading into "no auth required".
 */
export function verifyWebhookAuth(authorizationHeader, { username, password } = {}) {
  const user = (username ?? process.env.PHONEPE_WEBHOOK_USERNAME ?? '').trim();
  const pass = (password ?? process.env.PHONEPE_WEBHOOK_PASSWORD ?? '').trim();
  if (!user || !pass) return false;

  const presented = (authorizationHeader ?? '').trim().toLowerCase();
  if (!presented) return false;

  const expected = expectedAuthorization(user, pass);
  return safeEqualHex(presented, expected);
}

/**
 * Normalise a webhook body into the fields the handler needs.
 *
 * PhonePe's docs are explicit that the `type` field should be ignored and the
 * `event` field used instead. `payload.state` is the authoritative status.
 *
 * `transactionId` is what makes replay safe: the `payments` table has a unique
 * index on `(provider, provider_txn_id)`, so a duplicate delivery -- and
 * PhonePe delivers at least once -- fails the insert rather than crediting the
 * order twice.
 */
export function parseWebhook(body) {
  if (!body || typeof body !== 'object') {
    throw new Error('webhook body is not an object');
  }

  const { event, payload } = body;
  if (!event || !payload) {
    throw new Error('webhook body missing event or payload');
  }

  const attempts = Array.isArray(payload.paymentDetails) ? payload.paymentDetails : [];
  // The most recent attempt carries the transaction we care about.
  const latest = attempts.length ? attempts[attempts.length - 1] : null;

  return {
    event,
    isOrderEvent: event === EVENTS.ORDER_COMPLETED || event === EVENTS.ORDER_FAILED,
    isRefundEvent: event === EVENTS.REFUND_COMPLETED || event === EVENTS.REFUND_FAILED,
    merchantOrderId: payload.merchantOrderId,
    phonepeOrderId: payload.orderId,
    state: payload.state, // COMPLETED | FAILED | PENDING
    amountPaise: payload.amount,
    transactionId: latest?.transactionId ?? null,
    paymentMode: latest?.paymentMode ?? null,
    errorCode: latest?.errorCode ?? null,

    // Refund events carry their own identifiers. `merchantRefundId` is the one
    // we generated and stored, so it is what ties the event back to our row --
    // `refundId` is PhonePe's and is only useful for display. On a refund
    // event, `originalMerchantOrderId` names the order rather than
    // `merchantOrderId`, which is why both are read here.
    merchantRefundId: payload.merchantRefundId ?? null,
    refundId: payload.refundId ?? null,
    originalMerchantOrderId: payload.originalMerchantOrderId ?? payload.merchantOrderId ?? null,

    raw: body,
  };
}
