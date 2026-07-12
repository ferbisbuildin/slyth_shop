/**
 * Rate limiter, exercised with server-only stripped (it cannot import in a
 * bare-node test otherwise). Same trick the phonepe suite uses.
 */
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'rl-'));
const src = readFileSync(new URL('../rate-limit.js', import.meta.url), 'utf8').replace(
  /^import 'server-only';\s*$/m,
  '',
);
const out = join(dir, 'rate-limit.mjs');
writeFileSync(out, src);
const { check } = await import(pathToFileURL(out).href);

let pass = 0;
let fail = 0;
const eq = (n, g, w) => {
  const ok = g === w;
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}`);
};

console.log('--- fixed window ---');
const key = 'orders:1.2.3.4';
eq('1st allowed', check(key, { limit: 3, windowMs: 60_000 }).ok, true);
eq('2nd allowed', check(key, { limit: 3, windowMs: 60_000 }).ok, true);
eq('3rd allowed', check(key, { limit: 3, windowMs: 60_000 }).ok, true);
eq('4th blocked', check(key, { limit: 3, windowMs: 60_000 }).ok, false);
eq('blocked has retryAfter > 0', check(key, { limit: 3, windowMs: 60_000 }).retryAfterSeconds > 0, true);

console.log('\n--- isolation ---');
eq('a different key is independent', check('orders:9.9.9.9', { limit: 3, windowMs: 60_000 }).ok, true);
eq('a different route name is independent', check('coupon:1.2.3.4', { limit: 3, windowMs: 60_000 }).ok, true);

console.log('\n--- window expiry ---');
const s = 'orders:reset';
check(s, { limit: 1, windowMs: 40 });
eq('over limit within window', check(s, { limit: 1, windowMs: 40 }).ok, false);
await new Promise((r) => setTimeout(r, 60));
eq('allowed again after window', check(s, { limit: 1, windowMs: 40 }).ok, true);

rmSync(dir, { recursive: true, force: true });

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
