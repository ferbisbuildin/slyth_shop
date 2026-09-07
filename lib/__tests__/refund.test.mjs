/**
 * Refund logic.
 *
 * Refunds move real money outward, so the properties worth pinning are the ones
 * that cost money when wrong:
 *
 *   - the cap: total refunded must never exceed what was charged, and a PENDING
 *     refund counts against it (money already promised);
 *   - idempotency: a redelivered webhook must not settle a refund twice;
 *   - the order only becomes REFUNDED when it is refunded in FULL.
 *
 * The amount cap lives in SQL (request_refund, migration 0011) because two
 * admins clicking at once would both pass a JavaScript check. This models that
 * function's logic so the rules themselves are pinned; the locking is Postgres'
 * job and is not modelled.
 */

let passed = 0;
let failed = 0;

function eq(label, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    console.log(`PASS  ${label}`);
    passed += 1;
  } else {
    console.error(`FAIL  ${label}\n      expected ${e}\n      got      ${a}`);
    failed += 1;
  }
}

function rejects(label, fn, match) {
  try {
    fn();
    console.error(`FAIL  ${label} (expected a rejection, got none)`);
    failed += 1;
  } catch (err) {
    if (!match || match.test(err.message)) {
      console.log(`PASS  ${label}`);
      passed += 1;
    } else {
      console.error(`FAIL  ${label} (wrong message: ${err.message})`);
      failed += 1;
    }
  }
}

/** Models request_refund + settle_refund from migration 0011. */
class RefundLedger {
  constructor({ totalPaise, status = 'PAID' }) {
    this.totalPaise = totalPaise;
    this.status = status;
    this.rows = [];
    this.seq = 0;
  }

  /** request_refund: the cap is checked against PENDING + COMPLETED. */
  request(amountPaise, merchantRefundId = `R${(this.seq += 1)}`) {
    if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
      throw new Error('refund amount must be positive');
    }
    if (!['PAID', 'FULFILLED', 'REFUNDED'].includes(this.status)) {
      throw new Error(`cannot refund an order in state ${this.status}`);
    }
    if (this.rows.some((r) => r.merchantRefundId === merchantRefundId)) {
      throw new Error('duplicate merchant_refund_id');
    }

    const already = this.rows
      .filter((r) => r.state === 'PENDING' || r.state === 'COMPLETED')
      .reduce((n, r) => n + r.amountPaise, 0);

    if (already + amountPaise > this.totalPaise) {
      throw new Error(
        `refund of ${amountPaise} exceeds the ${this.totalPaise - already} remaining on this order`,
      );
    }

    const row = { merchantRefundId, amountPaise, state: 'PENDING' };
    this.rows.push(row);
    return row;
  }

  /** settle_refund: only a PENDING row moves, so redelivery is a no-op. */
  settle(merchantRefundId, state) {
    const row = this.rows.find((r) => r.merchantRefundId === merchantRefundId);
    if (!row || row.state !== 'PENDING') return false;

    row.state = state;

    if (state === 'COMPLETED') {
      const settled = this.rows
        .filter((r) => r.state === 'COMPLETED')
        .reduce((n, r) => n + r.amountPaise, 0);
      if (settled >= this.totalPaise) this.status = 'REFUNDED';
    }
    return true;
  }

  completed() {
    return this.rows.filter((r) => r.state === 'COMPLETED').reduce((n, r) => n + r.amountPaise, 0);
  }
}

const TOTAL = 189900; // ₹1899

console.log('--- the cap ---');
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(TOTAL);
  eq('a full refund is allowed', l.rows[0].amountPaise, TOTAL);
  rejects('a second refund on a fully-refunded order is refused', () => l.request(100), /exceeds/);
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(100000);
  l.request(89900);
  eq('partial refunds may sum to exactly the total', l.rows.length, 2);
  rejects('but not one paisa beyond it', () => l.request(1), /exceeds/);
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  rejects('a single over-refund is refused', () => l.request(TOTAL + 1), /exceeds/);
  eq('and nothing was recorded', l.rows.length, 0);
}
{
  // The reason PENDING counts: two concurrent requests that each fit alone.
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(150000);
  rejects(
    'a pending refund counts against the cap',
    () => l.request(100000),
    /exceeds/,
  );
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(150000, 'R-a');
  l.settle('R-a', 'FAILED');
  eq('a failed refund frees its amount again', l.request(150000, 'R-b').amountPaise, 150000);
}
rejects('a zero refund is refused', () => new RefundLedger({ totalPaise: TOTAL }).request(0));
rejects('a negative refund is refused', () => new RefundLedger({ totalPaise: TOTAL }).request(-100));

console.log('\n--- refundable states ---');
for (const status of ['PAID', 'FULFILLED']) {
  const l = new RefundLedger({ totalPaise: TOTAL, status });
  eq(`${status} may be refunded`, l.request(1000).state, 'PENDING');
}
for (const status of ['CREATED', 'PENDING_PAYMENT', 'FAILED', 'CANCELLED', 'EXPIRED']) {
  rejects(
    `${status} may not be refunded — it was never charged`,
    () => new RefundLedger({ totalPaise: TOTAL, status }).request(1000),
    /cannot refund an order in state/,
  );
}

console.log('\n--- idempotency ---');
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(TOTAL, 'R-1');
  eq('the first settlement moves the refund', l.settle('R-1', 'COMPLETED'), true);
  eq('a redelivered webhook does not', l.settle('R-1', 'COMPLETED'), false);
  eq('and the amount is counted once', l.completed(), TOTAL);
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(TOTAL, 'R-1');
  l.settle('R-1', 'COMPLETED');
  eq('a completed refund cannot be reopened as failed', l.settle('R-1', 'FAILED'), false);
  eq('and stays completed', l.rows[0].state, 'COMPLETED');
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  eq('settling an unknown refund is a no-op', l.settle('nope', 'COMPLETED'), false);
}
rejects(
  'the same merchant_refund_id cannot be reused',
  () => {
    const l = new RefundLedger({ totalPaise: TOTAL });
    l.request(1000, 'R-dup');
    l.request(1000, 'R-dup');
  },
  /duplicate/,
);

console.log('\n--- the order status ---');
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(100000, 'R-1');
  l.settle('R-1', 'COMPLETED');
  eq('a partial refund leaves the order PAID', l.status, 'PAID');
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(100000, 'R-1');
  l.request(89900, 'R-2');
  l.settle('R-1', 'COMPLETED');
  eq('still PAID after the first half settles', l.status, 'PAID');
  l.settle('R-2', 'COMPLETED');
  eq('REFUNDED once the parts add up to the whole', l.status, 'REFUNDED');
}
{
  const l = new RefundLedger({ totalPaise: TOTAL, status: 'FULFILLED' });
  l.request(TOTAL, 'R-1');
  l.settle('R-1', 'COMPLETED');
  eq('a fulfilled order also becomes REFUNDED', l.status, 'REFUNDED');
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(TOTAL, 'R-1');
  l.settle('R-1', 'PENDING');
  eq('a refund left pending does not change the order', l.status, 'PAID');
}
{
  const l = new RefundLedger({ totalPaise: TOTAL });
  l.request(TOTAL, 'R-1');
  l.settle('R-1', 'FAILED');
  eq('a failed refund does not mark the order refunded', l.status, 'PAID');
  eq('and nothing counts as refunded', l.completed(), 0);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
