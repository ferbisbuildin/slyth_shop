import 'server-only';

import { getAllProducts, getProductBySlug } from './products';

/**
 * Catalog reads that tolerate an unprovisioned database.
 *
 * Supabase is created by the account owner, not by the build. Until the
 * environment variables exist, every catalog query throws. A storefront that
 * 500s on its own home page is worse than one that renders its chrome and says
 * the catalog is unavailable, so these wrappers swallow the error and report it
 * through `available`.
 *
 * Once Supabase is live these become straight pass-throughs and `available` is
 * always true. See docs/SUPABASE_SETUP.md.
 */
const configured = () =>
  Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY),
  );

export async function safeGetAllProducts() {
  if (!configured()) return { products: [], available: false };
  try {
    return { products: await getAllProducts(), available: true };
  } catch (err) {
    console.error('[catalog] getAllProducts failed:', err?.message ?? err);
    return { products: [], available: false };
  }
}

export async function safeGetProductBySlug(slug) {
  if (!configured()) return { product: null, available: false };
  try {
    return { product: await getProductBySlug(slug), available: true };
  } catch (err) {
    console.error(`[catalog] getProductBySlug(${slug}) failed:`, err?.message ?? err);
    return { product: null, available: false };
  }
}
