/**
 * Slug generation for product URLs.
 *
 * `products.slug` is `text not null unique` and is the storefront's public
 * identifier (/product/<slug>). Two properties matter:
 *
 *   1. It must be stable and readable. A random suffix on every product turns
 *      /product/oversized-tee into /product/oversized-tee-k3n1, which is ugly
 *      in a share link and impossible for the shop owner to recognise.
 *   2. It must never collide. The unique constraint means a collision is a
 *      failed insert, and an admin who has just filled in a long form should
 *      not be handed a raw Postgres error.
 *
 * Randomness gives (1) away to buy a weak version of (2) -- four base36
 * characters still collide, just rarely enough that it surfaces in production
 * rather than in testing. Counting up is exact: the caller asks the database
 * what already exists and takes the first free suffix.
 */

/** Combining diacritical marks, stripped after NFKD so "Café" -> "cafe". */
const COMBINING_MARKS = /[̀-ͯ]/g;

/**
 * Reduce a human title to a URL-safe slug body.
 *
 * Truncation happens before the trailing-dash trim so a cut that lands on a
 * separator does not leave "long-product-name-" with a dangling dash.
 */
export function slugify(input) {
  return String(input ?? '')
    .normalize('NFKD')
    .replace(COMBINING_MARKS, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

/**
 * The first free slug of the form `base`, `base-2`, `base-3`, ...
 *
 * `existing` is the set of slugs already taken. Passing the set in rather than
 * querying here keeps this function pure and unit-testable; the caller does the
 * one database round trip.
 */
export function firstFreeSlug(base, existing) {
  const taken = existing instanceof Set ? existing : new Set(existing ?? []);
  const root = base || 'product';

  if (!taken.has(root)) return root;

  // Bounded rather than `while (true)`: a runaway loop against a hostile or
  // broken `existing` is a hung request, and 1000 variants of one name is
  // already far past anything legitimate.
  for (let n = 2; n <= 1000; n += 1) {
    const candidate = `${root}-${n}`;
    if (!taken.has(candidate)) return candidate;
  }

  throw new Error(`Could not find a free slug for "${root}" after 1000 attempts.`);
}
