/**
 * Translate the legacy page-key navigation contract into real URLs.
 *
 * The view components predate routing. They call `onNavigate('shop', { category })`
 * with a page key and a params bag, which the old SPA fed into a switch. Rather
 * than rewrite fifteen call sites across nine files, the client adapters route
 * through here: the views keep their contract, and URL construction happens in
 * exactly one place.
 *
 * Anything not in the map is treated as an already-formed path, so a caller can
 * pass '/checkout' directly.
 */
const PAGE_PATHS = {
  home: '/',
  shop: '/shop',
  cart: '/cart',
  checkout: '/checkout',
  account: '/account',
  wishlist: '/wishlist',
  tracking: '/track',
  track: '/track',
  support: '/support',
  auth: '/login',
  login: '/login',
  collections: '/collections',
  static: '/pages/about-us',
};

/** 'Shipping Policy' -> 'shipping-policy'. Mirrors app/(shop)/pages/[slug]. */
export const slugify = (label) =>
  String(label)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export function pageToPath(page, params = {}) {
  if (typeof page === 'string' && page.startsWith('/')) return page;

  // The old 'static' page carried its section in a `tab` param.
  if (page === 'static' && params.tab) return `/pages/${slugify(params.tab)}`;

  const base = PAGE_PATHS[page] ?? '/';

  // Only /shop reads query params. Everything else ignores them, as the SPA did.
  if (base === '/shop') {
    const qs = new URLSearchParams();
    if (params.category) qs.set('category', params.category);
    if (params.collection) qs.set('collection', params.collection);
    if (params.search) qs.set('search', params.search);
    const query = qs.toString();
    return query ? `${base}?${query}` : base;
  }

  if (base === '/track' && params.trackingNum) {
    return `/track?id=${encodeURIComponent(params.trackingNum)}`;
  }

  return base;
}
