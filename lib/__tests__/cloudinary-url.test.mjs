import {
  getOptimizedCloudinaryUrl,
  extractCloudinaryPublicId,
  CLOUDINARY_BREAKPOINTS,
} from '../cloudinary-url.js';

let pass = 0, fail = 0;
const eq = (name, got, want) => {
  const ok = Object.is(got, want);
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
  if (!ok) console.log(`        got ${JSON.stringify(got)}  want ${JSON.stringify(want)}`);
};

console.log('--- non-Cloudinary URLs pass through untouched ---');
eq('empty string', getOptimizedCloudinaryUrl(''), '');
eq('null/undefined', getOptimizedCloudinaryUrl(null), '');
eq('local asset', getOptimizedCloudinaryUrl('/images/hero_athlete.webp'), '/images/hero_athlete.webp');
eq('external URL', getOptimizedCloudinaryUrl('https://example.com/photo.jpg'), 'https://example.com/photo.jpg');

console.log('\n--- 3 fixed breakpoints injected into raw Cloudinary URLs ---');
const rawUrl = 'https://res.cloudinary.com/slyth/image/upload/v1710000000/slyth_shop/products/hoodie.jpg';

eq(
  'thumb breakpoint (300x300 fill)',
  getOptimizedCloudinaryUrl(rawUrl, 'thumb'),
  `https://res.cloudinary.com/slyth/image/upload/${CLOUDINARY_BREAKPOINTS.thumb}/v1710000000/slyth_shop/products/hoodie.jpg`
);

eq(
  'card breakpoint (700 limit, default)',
  getOptimizedCloudinaryUrl(rawUrl),
  `https://res.cloudinary.com/slyth/image/upload/${CLOUDINARY_BREAKPOINTS.card}/v1710000000/slyth_shop/products/hoodie.jpg`
);

eq(
  'card breakpoint explicit',
  getOptimizedCloudinaryUrl(rawUrl, 'card'),
  `https://res.cloudinary.com/slyth/image/upload/${CLOUDINARY_BREAKPOINTS.card}/v1710000000/slyth_shop/products/hoodie.jpg`
);

eq(
  'detail breakpoint (1400 limit)',
  getOptimizedCloudinaryUrl(rawUrl, 'detail'),
  `https://res.cloudinary.com/slyth/image/upload/${CLOUDINARY_BREAKPOINTS.detail}/v1710000000/slyth_shop/products/hoodie.jpg`
);

console.log('\n--- replaces existing transformation flags cleanly ---');
const transformedUrl = 'https://res.cloudinary.com/slyth/image/upload/w_2000,q_auto/v1710000000/slyth_shop/products/hoodie.jpg';
eq(
  'replaces old w_2000 with card preset',
  getOptimizedCloudinaryUrl(transformedUrl, 'card'),
  `https://res.cloudinary.com/slyth/image/upload/${CLOUDINARY_BREAKPOINTS.card}/v1710000000/slyth_shop/products/hoodie.jpg`
);

console.log('\n--- extractCloudinaryPublicId ---');
eq(
  'extracts public ID from full URL with version',
  extractCloudinaryPublicId(rawUrl),
  'slyth_shop/products/hoodie'
);

eq(
  'extracts public ID from transformed URL',
  extractCloudinaryPublicId(transformedUrl),
  'slyth_shop/products/hoodie'
);

eq(
  'handles raw public ID directly',
  extractCloudinaryPublicId('slyth_shop/products/hoodie'),
  'slyth_shop/products/hoodie'
);

eq(
  'handles raw public ID with extension',
  extractCloudinaryPublicId('slyth_shop/products/hoodie.png'),
  'slyth_shop/products/hoodie'
);

eq(
  'rejects non-Cloudinary URL',
  extractCloudinaryPublicId('https://example.com/photo.jpg'),
  null
);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
