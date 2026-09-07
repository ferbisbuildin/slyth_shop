/**
 * Slug tests.
 *
 * The properties worth pinning: a slug is URL-safe, it is stable for a given
 * name (no randomness), and it never returns a value the caller told us was
 * taken. That last one is the whole reason this module exists -- products.slug
 * is UNIQUE, so a colliding slug is a failed insert in an admin's face.
 */
import { slugify, firstFreeSlug } from '../slug.js';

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

function throws(label, fn) {
  try {
    fn();
    console.error(`FAIL  ${label} (expected a throw, got none)`);
    failed += 1;
  } catch {
    console.log(`PASS  ${label}`);
    passed += 1;
  }
}

console.log('--- slugify ---');
eq('lowercases and hyphenates', slugify('SLYTH Oversized Tee'), 'slyth-oversized-tee');
eq('collapses runs of separators', slugify('Drop   01 --- Riders'), 'drop-01-riders');
eq('strips leading and trailing separators', slugify('  !!Hoodie!!  '), 'hoodie');
eq('strips diacritics rather than the letter', slugify('Café Noir'), 'cafe-noir');
eq('drops emoji and symbols', slugify('Tee 🔥 v2'), 'tee-v2');
eq('keeps digits', slugify('Drop 01'), 'drop-01');
eq('empty input yields empty string', slugify(''), '');
eq('null input does not throw', slugify(null), '');
eq('undefined input does not throw', slugify(undefined), '');
eq('caps length at 60', slugify('a'.repeat(200)).length, 60);
eq(
  'a truncated slug never ends in a dash',
  slugify(`${'a'.repeat(59)} bcdef`).endsWith('-'),
  false,
);
eq('is deterministic, not random', slugify('Same Name'), slugify('Same Name'));

console.log('\n--- firstFreeSlug ---');
eq('returns the base when nothing is taken', firstFreeSlug('tee', []), 'tee');
eq('appends -2 on the first collision', firstFreeSlug('tee', ['tee']), 'tee-2');
eq('counts up past a run', firstFreeSlug('tee', ['tee', 'tee-2', 'tee-3']), 'tee-4');
eq('fills a gap rather than always taking the end', firstFreeSlug('tee', ['tee', 'tee-3']), 'tee-2');
eq('accepts a Set as well as an array', firstFreeSlug('tee', new Set(['tee'])), 'tee-2');
eq('handles a null existing list', firstFreeSlug('tee', null), 'tee');
eq('substitutes a base when the name slugified to nothing', firstFreeSlug('', []), 'product');
eq('an unrelated slug does not force a suffix', firstFreeSlug('tee', ['hoodie']), 'tee');
eq(
  'a prefix match is not a collision',
  firstFreeSlug('tee', ['tee-shirt', 'teeth']),
  'tee',
);

throws('gives up rather than looping forever', () => {
  const all = new Set(['tee']);
  for (let n = 2; n <= 1000; n += 1) all.add(`tee-${n}`);
  firstFreeSlug('tee', all);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
