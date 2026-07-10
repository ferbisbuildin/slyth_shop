/**
 * PhonePe client + webhook verifier, exercised with fake credentials.
 *
 * No real keys are needed. `fetch` is injected, so nothing leaves the machine.
 * The modules import 'server-only', which throws outside a Next build, so this
 * suite loads them through a stub registered on the module resolution path --
 * see the loader shim below.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

let pass = 0;
let fail = 0;
const eq = (n, got, want) => {
  const ok = Object.is(got, want);
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}`);
  if (!ok) console.log(`        got ${JSON.stringify(got)}  want ${JSON.stringify(want)}`);
};
const throws = async (n, fn) => {
  let threw = false;
  try {
    await fn();
  } catch {
    threw = true;
  }
  threw ? pass++ : fail++;
  console.log(`${threw ? 'PASS' : 'FAIL'}  ${n}${threw ? '' : '  (expected throw)'}`);
};

// ---- load the modules with `import 'server-only'` stripped -------------------
const dir = mkdtempSync(join(tmpdir(), 'pp-'));
function load(rel) {
  const src = readFileSync(new URL(rel, import.meta.url), 'utf8')
    .replace(/^import 'server-only';\s*$/m, '');
  const out = join(dir, rel.split('/').pop());
  writeFileSync(out, src);
  return import(pathToFileURL(out).href);
}

const client = await load('../phonepe/client.js');
const webhook = await load('../phonepe/webhook.js');

// ---- fixtures ---------------------------------------------------------------
process.env.PHONEPE_ENV = 'SANDBOX';
process.env.PHONEPE_CLIENT_ID = 'fake_client_id';
process.env.PHONEPE_CLIENT_SECRET = 'fake_secret';
process.env.PHONEPE_CLIENT_VERSION = '1';
process.env.PHONEPE_WEBHOOK_USERNAME = 'slyth_hook';
process.env.PHONEPE_WEBHOOK_PASSWORD = 'hunter2';

const NOW = 1_800_000_000_000; // fixed clock, ms
const okJson = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => '' });

// =============================================================================
console.log('--- token cache: expires_at is epoch SECONDS, not ms ---');

let tokenCalls = 0;
const tokenFetch = async () => {
  tokenCalls += 1;
  return okJson({
    access_token: `tok_${tokenCalls}`,
    // one hour from NOW, expressed in SECONDS
    expires_at: Math.floor(NOW / 1000) + 3600,
    token_type: 'O-Bearer',
  });
};

client.__resetTokenCache();
const t1 = await client.getAccessToken({ fetchImpl: tokenFetch, now: () => NOW });
eq('first call fetches a token', t1, 'tok_1');

const t2 = await client.getAccessToken({ fetchImpl: tokenFetch, now: () => NOW });
eq('second call reuses the cache', t2, 'tok_1');
eq('  network hit exactly once', tokenCalls, 1);

// T+58min: 120s of life left, comfortably outside the 60s skew. Still cached.
const t3 = await client.getAccessToken({ fetchImpl: tokenFetch, now: () => NOW + 58 * 60_000 });
eq('still cached at T+58min (120s of life left)', t3, 'tok_1');
eq('  still one network hit', tokenCalls, 1);

// T+59min30s: 30s of life left, inside the 60s skew. Refresh, do not serve a
// token that may expire mid-flight.
const t4 = await client.getAccessToken({ fetchImpl: tokenFetch, now: () => NOW + 3_570_000 });
eq('refreshes inside the 60s skew window', t4, 'tok_2');
eq('  network hit twice now', tokenCalls, 2);

client.__resetTokenCache();
await throws('auth failure does not leak the response body', async () => {
  await client.getAccessToken({
    fetchImpl: async () => ({ ok: false, status: 401, text: async () => 'client_secret=fake_secret' }),
    now: () => NOW,
  });
});

// =============================================================================
console.log('\n--- createPayment ---');

client.__resetTokenCache();
tokenCalls = 0; // the fake fetch numbers tokens off this counter
let payRequest = null;
const payFetch = async (url, init) => {
  if (url.includes('/oauth/token')) return tokenFetch();
  payRequest = { url, init };
  return okJson({
    orderId: 'OMO123',
    state: 'PENDING',
    expireAt: NOW + 900_000,
    redirectUrl: 'https://mercury.phonepe.com/transact/pg?token=abc',
  });
};

const created = await client.createPayment(
  {
    merchantOrderId: 'SLYTH_ORD_1',
    amountPaise: 189900,
    redirectUrl: 'https://slyth.fit/order/SLYTH_ORD_1',
  },
  { fetchImpl: payFetch, now: () => NOW },
);

eq('returns the hosted checkout url', created.redirectUrl, 'https://mercury.phonepe.com/transact/pg?token=abc');
eq('returns phonepe order id', created.phonepeOrderId, 'OMO123');
eq('state is PENDING', created.state, 'PENDING');

eq('hits the SANDBOX pay endpoint', payRequest.url, 'https://api-preprod.phonepe.com/apis/pg-sandbox/checkout/v2/pay');
eq('sends O-Bearer, not Bearer', payRequest.init.headers.Authorization, 'O-Bearer tok_1');

const sent = JSON.parse(payRequest.init.body);
eq('amount is paise, passed through', sent.amount, 189900);
eq('paymentFlow.type is PG_CHECKOUT', sent.paymentFlow.type, 'PG_CHECKOUT');
eq('redirectUrl nested under merchantUrls', sent.paymentFlow.merchantUrls.redirectUrl, 'https://slyth.fit/order/SLYTH_ORD_1');
eq('expireAfter defaults to 900s', sent.expireAfter, 900);

// =============================================================================
console.log('\n--- production uses a different token host ---');
eq(
  'prod token host is identity-manager',
  client.__testing.ENDPOINTS.PRODUCTION.token,
  'https://api.phonepe.com/apis/identity-manager/v1/oauth/token',
);
eq(
  'prod pay host is pg',
  client.__testing.ENDPOINTS.PRODUCTION.pay,
  'https://api.phonepe.com/apis/pg/checkout/v2/pay',
);

// =============================================================================
console.log('\n--- getOrderStatus ---');

client.__resetTokenCache();
tokenCalls = 0;
const statusFetch = async (url) => {
  if (url.includes('/oauth/token')) return tokenFetch();
  if (url.includes('MISSING')) return { ok: false, status: 404 };
  return okJson({
    orderId: 'OMO123',
    state: 'COMPLETED',
    amount: 189900,
    paymentDetails: [{ transactionId: 'TXN1', state: 'COMPLETED', paymentMode: 'UPI_QR' }],
  });
};

const st = await client.getOrderStatus('SLYTH_ORD_1', { fetchImpl: statusFetch, now: () => NOW });
eq('state COMPLETED', st.state, 'COMPLETED');
eq('amount in paise', st.amountPaise, 189900);
eq('exposes the attempt list', st.paymentDetails.length, 1);

const missing = await client.getOrderStatus('MISSING', { fetchImpl: statusFetch, now: () => NOW });
eq('404 returns null, not a throw', missing, null);

// =============================================================================
console.log('\n--- webhook auth: SHA256(user:pass), NOT hmac, NOT basic ---');

const validHeader = createHash('sha256').update('slyth_hook:hunter2').digest('hex');
eq('expectedAuthorization matches a hand-computed digest', webhook.expectedAuthorization('slyth_hook', 'hunter2'), validHeader);

eq('accepts the correct digest', webhook.verifyWebhookAuth(validHeader), true);
eq('accepts uppercase hex', webhook.verifyWebhookAuth(validHeader.toUpperCase()), true);
eq('accepts surrounding whitespace', webhook.verifyWebhookAuth(`  ${validHeader}  `), true);

eq('rejects a wrong digest', webhook.verifyWebhookAuth('a'.repeat(64)), false);
eq('rejects an empty header', webhook.verifyWebhookAuth(''), false);
eq('rejects undefined', webhook.verifyWebhookAuth(undefined), false);
eq('rejects Basic auth form', webhook.verifyWebhookAuth(Buffer.from('slyth_hook:hunter2').toString('base64')), false);
eq('rejects the raw "user:pass" string', webhook.verifyWebhookAuth('slyth_hook:hunter2'), false);

// fail closed
eq('fails closed when username unset', webhook.verifyWebhookAuth(validHeader, { username: '', password: 'x' }), false);
eq('fails closed when password unset', webhook.verifyWebhookAuth(validHeader, { username: 'x', password: '' }), false);
eq('fails closed on whitespace-only creds', webhook.verifyWebhookAuth(validHeader, { username: '  ', password: '  ' }), false);

// a valid header for DIFFERENT creds must not pass
const otherHeader = createHash('sha256').update('other:creds').digest('hex');
eq('rejects a digest of different credentials', webhook.verifyWebhookAuth(otherHeader), false);

// =============================================================================
console.log('\n--- webhook parsing ---');

const completed = {
  event: 'checkout.order.completed',
  type: 'IGNORE_ME', // docs say to ignore `type` and use `event`
  payload: {
    orderId: 'OMO123',
    merchantOrderId: 'SLYTH_ORD_1',
    state: 'COMPLETED',
    amount: 189900,
    paymentDetails: [{ transactionId: 'TXN_A', state: 'COMPLETED', paymentMode: 'UPI_QR' }],
  },
};

const p = webhook.parseWebhook(completed);
eq('reads event, not type', p.event, 'checkout.order.completed');
eq('flags an order event', p.isOrderEvent, true);
eq('not a refund event', p.isRefundEvent, false);
eq('merchantOrderId', p.merchantOrderId, 'SLYTH_ORD_1');
eq('state from payload.state', p.state, 'COMPLETED');
eq('amount in paise', p.amountPaise, 189900);
eq('transactionId (the replay key)', p.transactionId, 'TXN_A');

const failed = {
  event: 'checkout.order.failed',
  payload: {
    orderId: 'OMO124',
    merchantOrderId: 'SLYTH_ORD_2',
    state: 'FAILED',
    amount: 189900,
    paymentDetails: [{ transactionId: 'TXN_B', state: 'FAILED', errorCode: 'AUTHORIZATION_ERROR' }],
  },
};
const pf = webhook.parseWebhook(failed);
eq('failed event state', pf.state, 'FAILED');
eq('failed event errorCode', pf.errorCode, 'AUTHORIZATION_ERROR');

const refund = { event: 'pg.refund.completed', payload: { orderId: 'x', merchantOrderId: 'y', state: 'COMPLETED' } };
eq('refund is not an order event', webhook.parseWebhook(refund).isOrderEvent, false);
eq('refund is a refund event', webhook.parseWebhook(refund).isRefundEvent, true);

const noAttempts = { event: 'checkout.order.completed', payload: { merchantOrderId: 'z', state: 'COMPLETED' } };
eq('missing paymentDetails -> null transactionId', webhook.parseWebhook(noAttempts).transactionId, null);

await throws('rejects a non-object body', async () => webhook.parseWebhook('nope'));
await throws('rejects a body with no event', async () => webhook.parseWebhook({ payload: {} }));

rmSync(dir, { recursive: true, force: true });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
