import 'server-only';

/**
 * PhonePe Payment Gateway, v2 Standard Checkout.
 *
 * Not the v1 flow. Most tutorials still show v1's `X-VERIFY` checksum
 * (`sha256(base64Payload + path + salt) + "###" + saltIndex`) with a saltKey
 * and saltIndex. That is deprecated. v2 uses OAuth: exchange client credentials
 * for a bearer token, then send `Authorization: O-Bearer <token>`.
 *
 * Docs (verified 2026-07-09):
 *   https://developer.phonepe.com/payment-gateway/website-integration/standard-checkout/api-integration
 */

const ENDPOINTS = {
  SANDBOX: {
    token: 'https://api-preprod.phonepe.com/apis/pg-sandbox/v1/oauth/token',
    pay: 'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay',
    status: (id) =>
      `https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/order/${encodeURIComponent(id)}/status`,
  },
  PRODUCTION: {
    // Note the different host for the token endpoint. This asymmetry is real,
    // not a typo: identity-manager, not pg.
    token: 'https://api.phonepe.com/apis/identity-manager/v1/oauth/token',
    pay: 'https://api.phonepe.com/apis/pg/checkout/v2/pay',
    status: (id) =>
      `https://api.phonepe.com/apis/pg/checkout/v2/order/${encodeURIComponent(id)}/status`,
  },
};

/** Refresh this many milliseconds before the token actually expires. */
const TOKEN_SKEW_MS = 60_000;

/** Module-scoped, so a warm lambda reuses the token across requests. */
let cachedToken = null; // { accessToken, expiresAtMs }

function config() {
  const env = (process.env.PHONEPE_ENV ?? 'SANDBOX').toUpperCase();
  const endpoints = ENDPOINTS[env];
  if (!endpoints) {
    throw new Error(`PHONEPE_ENV must be SANDBOX or PRODUCTION, got "${env}"`);
  }

  const clientId = process.env.PHONEPE_CLIENT_ID;
  const clientSecret = process.env.PHONEPE_CLIENT_SECRET;
  const clientVersion = process.env.PHONEPE_CLIENT_VERSION;

  if (!clientId || !clientSecret || !clientVersion) {
    throw new Error(
      'PhonePe is not configured: PHONEPE_CLIENT_ID, PHONEPE_CLIENT_SECRET and ' +
        'PHONEPE_CLIENT_VERSION must all be set.',
    );
  }

  return { env, endpoints, clientId, clientSecret, clientVersion };
}

/** Exposed for tests; clears the module-scoped token cache. */
export function __resetTokenCache() {
  cachedToken = null;
}

/**
 * Fetch an access token, or return the cached one if it has life left.
 *
 * `expires_at` is epoch **seconds**, not milliseconds. Treating it as ms puts
 * expiry in 1970 and every request re-authenticates; treating ms as seconds
 * caches a dead token for fifty thousand years. Both are silent.
 */
export async function getAccessToken({ fetchImpl = fetch, now = () => Date.now() } = {}) {
  const t = now();
  if (cachedToken && cachedToken.expiresAtMs - TOKEN_SKEW_MS > t) {
    return cachedToken.accessToken;
  }

  const { endpoints, clientId, clientSecret, clientVersion } = config();

  const body = new URLSearchParams({
    client_id: clientId,
    client_version: clientVersion,
    client_secret: clientSecret,
    grant_type: 'client_credentials',
  });

  const res = await fetchImpl(endpoints.token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!res.ok) {
    // Never echo the response body: it can contain the client_secret we sent.
    throw new Error(`PhonePe auth failed: HTTP ${res.status}`);
  }

  const data = await res.json();
  if (!data.access_token || !data.expires_at) {
    throw new Error('PhonePe auth response missing access_token or expires_at');
  }

  cachedToken = {
    accessToken: data.access_token,
    expiresAtMs: Number(data.expires_at) * 1000,
  };
  return cachedToken.accessToken;
}

async function authorizedFetch(url, init, deps) {
  const token = await getAccessToken(deps);
  const fetchImpl = deps?.fetchImpl ?? fetch;
  return fetchImpl(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `O-Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
}

/**
 * Create a payment and get the hosted-checkout URL to redirect the browser to.
 *
 * `amountPaise` is passed straight through: PhonePe's `amount` is in paise,
 * with a documented minimum of 100. `merchantOrderId` must match
 * `^[A-Za-z0-9_-]{1,63}$` -- the same constraint the orders table enforces.
 */
export async function createPayment(
  { merchantOrderId, amountPaise, redirectUrl, expireAfterSeconds = 900, metaInfo },
  deps = {},
) {
  const { endpoints } = config();

  const payload = {
    merchantOrderId,
    amount: amountPaise,
    expireAfter: expireAfterSeconds,
    paymentFlow: {
      type: 'PG_CHECKOUT',
      merchantUrls: { redirectUrl },
    },
    ...(metaInfo ? { metaInfo } : {}),
  };

  const res = await authorizedFetch(endpoints.pay, { method: 'POST', body: JSON.stringify(payload) }, deps);

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`PhonePe createPayment failed: HTTP ${res.status} ${detail.slice(0, 200)}`);
  }

  const data = await res.json();
  if (!data.redirectUrl) {
    throw new Error('PhonePe createPayment response missing redirectUrl');
  }

  return {
    phonepeOrderId: data.orderId,
    state: data.state,
    expireAt: data.expireAt,
    redirectUrl: data.redirectUrl,
  };
}

/**
 * Authoritative order state, straight from PhonePe.
 *
 * The browser landing on our redirectUrl proves nothing -- a user can type that
 * URL. Only this call, or a verified webhook, may move an order to PAID.
 */
export async function getOrderStatus(merchantOrderId, deps = {}) {
  const { endpoints } = config();

  const res = await authorizedFetch(endpoints.status(merchantOrderId), { method: 'GET' }, deps);

  if (res.status === 404) return null;
  if (!res.ok) {
    throw new Error(`PhonePe getOrderStatus failed: HTTP ${res.status}`);
  }

  const data = await res.json();
  return {
    phonepeOrderId: data.orderId,
    state: data.state, // PENDING | COMPLETED | FAILED
    amountPaise: data.amount,
    expireAt: data.expireAt,
    paymentDetails: data.paymentDetails ?? [],
  };
}

export const __testing = { ENDPOINTS, TOKEN_SKEW_MS };
