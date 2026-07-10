import { pageToPath, slugify } from '../navigate.js';

let pass = 0, fail = 0;
const eq = (n, g, w) => {
  const ok = g === w; ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${n.padEnd(48)} ${g}`);
  if (!ok) console.log(`       want ${w}`);
};

console.log('--- page keys -> paths ---');
eq('home', pageToPath('home'), '/');
eq('shop', pageToPath('shop'), '/shop');
eq('cart', pageToPath('cart'), '/cart');
eq('checkout', pageToPath('checkout'), '/checkout');
eq('tracking -> /track', pageToPath('tracking'), '/track');
eq('auth -> /login', pageToPath('auth'), '/login');
eq('unknown key falls back to /', pageToPath('nonsense'), '/');

console.log('\n--- shop query params ---');
eq('category', pageToPath('shop', { category: 'Tees' }), '/shop?category=Tees');
eq('collection', pageToPath('shop', { collection: 'Drop 01' }), '/shop?collection=Drop+01');
eq('search', pageToPath('shop', { search: 'hoodie' }), '/shop?search=hoodie');
eq('params ignored off /shop', pageToPath('cart', { category: 'Tees' }), '/cart');

console.log('\n--- static pages ---');
eq('static + tab', pageToPath('static', { tab: 'Shipping Policy' }), '/pages/shipping-policy');
eq('static bare', pageToPath('static'), '/pages/about-us');
eq('slugify', slugify('Terms of Service'), 'terms-of-service');

console.log('\n--- tracking ---');
eq('track + number is url-encoded', pageToPath('tracking', { trackingNum: 'AB 12' }), '/track?id=AB%2012');

console.log('\n--- an existing path passes through untouched ---');
eq('/checkout', pageToPath('/checkout'), '/checkout');
eq('/product/x', pageToPath('/product/x'), '/product/x');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
