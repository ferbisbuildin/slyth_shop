import { NextResponse } from 'next/server';

import { getAllProducts } from '@/lib/products';

export const runtime = 'nodejs';
// The catalog changes rarely. Cache at the edge for a minute so the search
// overlay does not hit the database on every keystroke-triggered mount.
export const revalidate = 60;

/**
 * GET /api/products
 *
 * The active catalog, for client components that cannot receive it as props --
 * chiefly the search overlay, which lives in the shared layout and so has no
 * page to hand it data.
 *
 * Public by design. It returns exactly what the anon key can already read
 * (active products and their variants), so it exposes nothing the storefront
 * does not already render.
 */
export async function GET() {
  try {
    const products = await getAllProducts();
    return NextResponse.json({ products });
  } catch (err) {
    console.error('[api/products]', err?.message ?? err);
    return NextResponse.json(
      { products: [], error: 'catalog unavailable' },
      { status: 503 },
    );
  }
}
