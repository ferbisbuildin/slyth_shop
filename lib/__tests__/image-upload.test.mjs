/**
 * Image upload validation tests.
 *
 * The property under test: the bytes decide the type. A file that claims
 * image/png in its MIME field but carries `<script>` must be refused, because
 * the bucket is public and served from a URL the storefront renders.
 */
import {
  sniffImageType,
  validateImageUpload,
  ImageError,
  MAX_IMAGE_BYTES,
} from '../image-upload.js';

let passed = 0;
let failed = 0;

function eq(label, actual, expected) {
  if (actual === expected) {
    console.log(`PASS  ${label}`);
    passed += 1;
  } else {
    console.error(`FAIL  ${label}\n      expected ${JSON.stringify(expected)}\n      got      ${JSON.stringify(actual)}`);
    failed += 1;
  }
}

function rejects(label, fn) {
  try {
    fn();
    console.error(`FAIL  ${label} (expected a rejection, got none)`);
    failed += 1;
  } catch (err) {
    if (err instanceof ImageError) {
      console.log(`PASS  ${label}`);
      passed += 1;
    } else {
      console.error(`FAIL  ${label} (threw ${err.name}: ${err.message})`);
      failed += 1;
    }
  }
}

/** Build a byte array from a signature plus filler. */
const bytesOf = (sig, length = 64) => {
  const out = new Uint8Array(length);
  out.set(sig, 0);
  return out;
};

const JPEG = bytesOf([0xff, 0xd8, 0xff, 0xe0]);
const PNG = bytesOf([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const WEBP = (() => {
  const b = new Uint8Array(64);
  b.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  b.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  return b;
})();
const AVIF = (() => {
  const b = new Uint8Array(64);
  b.set([0x00, 0x00, 0x00, 0x20], 0); // box size
  b.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
  b.set([0x61, 0x76, 0x69, 0x66], 8); // major brand: avif
  return b;
})();

/**
 * The common real-world AVIF: major brand `mif1`, with `avif` appearing in the
 * compatible-brands list rather than at offset 8.
 */
const AVIF_MIF1 = (() => {
  const b = new Uint8Array(64);
  b.set([0x00, 0x00, 0x00, 0x1c], 0); // box size (28)
  b.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
  b.set([0x6d, 0x69, 0x66, 0x31], 8); // major brand: mif1
  b.set([0x00, 0x00, 0x00, 0x00], 12); // minor version
  b.set([0x6d, 0x69, 0x66, 0x31], 16); // compatible: mif1
  b.set([0x61, 0x76, 0x69, 0x66], 20); // compatible: avif
  return b;
})();

/** An ISO base-media file that is NOT an image: an MP4. */
const MP4 = (() => {
  const b = new Uint8Array(64);
  b.set([0x00, 0x00, 0x00, 0x18], 0);
  b.set([0x66, 0x74, 0x79, 0x70], 4); // ftyp
  b.set([0x69, 0x73, 0x6f, 0x6d], 8); // major brand: isom
  b.set([0x69, 0x73, 0x6f, 0x6d], 16); // compatible: isom
  b.set([0x6d, 0x70, 0x34, 0x32], 20); // compatible: mp42
  return b;
})();

const textBytes = (s) => new TextEncoder().encode(s);

console.log('--- sniffImageType ---');
eq('detects JPEG', sniffImageType(JPEG), 'image/jpeg');
eq('detects PNG', sniffImageType(PNG), 'image/png');
eq('detects WebP', sniffImageType(WEBP), 'image/webp');
eq('detects AVIF with an avif major brand', sniffImageType(AVIF), 'image/avif');
eq('detects AVIF whose major brand is mif1', sniffImageType(AVIF_MIF1), 'image/avif');
eq('does not mistake an MP4 for an image', sniffImageType(MP4), null);
eq('rejects HTML', sniffImageType(textBytes('<html><script>alert(1)</script>')), null);
eq('rejects SVG, which is a script container', sniffImageType(textBytes('<svg onload="alert(1)">')), null);
eq('rejects a PHP payload', sniffImageType(textBytes('<?php system($_GET[0]); ?>')), null);
eq('rejects an empty buffer', sniffImageType(new Uint8Array(0)), null);
eq(
  'rejects RIFF that is not WebP (a .wav, say)',
  sniffImageType((() => { const b = new Uint8Array(64); b.set([0x52, 0x49, 0x46, 0x46], 0); b.set([0x57, 0x41, 0x56, 0x45], 8); return b; })()),
  null,
);
eq('a near-miss PNG signature is not a PNG', sniffImageType(bytesOf([0x89, 0x50, 0x4e, 0x46])), null);

console.log('\n--- validateImageUpload ---');
const PRODUCT_UUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';

{
  const r = validateImageUpload({ bytes: PNG, size: 1024, productId: PRODUCT_UUID, now: () => 1700000000000, random: () => 0.5 });
  eq('returns the sniffed type', r.contentType, 'image/png');
  eq('files under the product id', r.path.startsWith(`products/${PRODUCT_UUID}/`), true);
  eq('extension comes from the detected type', r.path.endsWith('.png'), true);
}
{
  const r = validateImageUpload({ bytes: JPEG, size: 1024, now: () => 1, random: () => 0.5 });
  eq('files unassigned uploads separately', r.path.startsWith('products/unassigned/'), true);
}
{
  // The whole point: the caller's claimed type is not consulted at all.
  const r = validateImageUpload({ bytes: JPEG, size: 10, productId: PRODUCT_UUID, now: () => 1, random: () => 0.1 });
  eq('a JPEG is stored as .jpg regardless of what was claimed', r.path.endsWith('.jpg'), true);
}

rejects('refuses an empty file', () => validateImageUpload({ bytes: PNG, size: 0 }));
rejects('refuses a file over 5 MB', () =>
  validateImageUpload({ bytes: PNG, size: MAX_IMAGE_BYTES + 1 }),
);
rejects('refuses HTML disguised as an image', () =>
  validateImageUpload({ bytes: textBytes('<script>alert(1)</script>'), size: 25 }),
);
rejects('refuses an SVG', () =>
  validateImageUpload({ bytes: textBytes('<svg xmlns="http://www.w3.org/2000/svg"/>'), size: 40 }),
);

console.log('\n--- path safety ---');
{
  // A traversal attempt has nowhere to enter: the path is built from the
  // product id, a timestamp and a random suffix, never the filename.
  const r = validateImageUpload({ bytes: PNG, size: 100, productId: PRODUCT_UUID, now: () => 1, random: () => 0.5 });
  eq('no traversal segment in a generated path', r.path.includes('..'), false);
  eq('no backslash in a generated path', r.path.includes('\\'), false);
  eq('path is confined to products/', r.path.startsWith('products/'), true);
}
{
  const a = validateImageUpload({ bytes: PNG, size: 100, productId: PRODUCT_UUID, now: () => 1, random: () => 0.1 });
  const b = validateImageUpload({ bytes: PNG, size: 100, productId: PRODUCT_UUID, now: () => 1, random: () => 0.9 });
  eq('two uploads in the same millisecond do not collide', a.path === b.path, false);
}

// productId reaches this function straight from a form field.
{
  const UUID = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
  const good = validateImageUpload({ bytes: PNG, size: 100, productId: UUID, now: () => 1, random: () => 0.5 });
  eq('a real uuid files under that product', good.path.startsWith(`products/${UUID}/`), true);
  eq('and keeps the detected extension', good.path.endsWith('.png'), true);

  for (const [label, hostile] of [
    ['traversal', '../../../secrets'],
    ['absolute path', '/etc/passwd'],
    ['nested path', 'a/b/c'],
    ['backslash', 'a\\b'],
    ['non-uuid text', 'p1'],
    ['empty', ''],
  ]) {
    const r = validateImageUpload({ bytes: PNG, size: 100, productId: hostile, now: () => 1, random: () => 0.5 });
    eq(`${label} cannot escape the bucket folder`, r.path.startsWith('products/unassigned/'), true);
    eq(`${label} leaves no traversal segment`, r.path.includes('..'), false);
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
