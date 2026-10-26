import 'server-only';

import { createServiceClient } from './supabase/server';

/**
 * Admin reads. Service-role, so they see everything RLS hides from customers.
 *
 * Every caller must have passed requireAdmin() first. These functions do not
 * check authorization themselves -- that is the caller's job, and keeping the
 * check at the route boundary means there is exactly one place to audit it.
 */

// ─── orders ───────────────────────────────────────────────────────────────────

export async function listOrders({ status = null, search = null, limit = 100 } = {}) {
  const supabase = createServiceClient();
  let q = supabase
    .from('orders')
    .select('id, merchant_order_id, email, phone, status, payment_method, total_paise, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (status) q = q.eq('status', status);
  if (search) {
    // The .or() argument is PostgREST filter grammar, not a value: commas and
    // dots and parens are structural. Interpolating raw user input lets a
    // crafted ?q= inject extra filter clauses. Strip every metacharacter and
    // cap the length, leaving only what an email or order id can contain.
    const safe = String(search).replace(/[^A-Za-z0-9@._\- ]/g, '').slice(0, 100);
    if (safe) {
      q = q.or(`email.ilike.%${safe}%,merchant_order_id.ilike.%${safe}%`);
    }
  }

  const { data, error } = await q;
  if (error) throw new Error(`listOrders: ${error.message}`);
  return data;
}

export async function getOrderDetail(merchantOrderId) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('orders')
    .select(
      `
      *,
      order_items ( id, name_snapshot, size_snapshot, color_snapshot, image_url_snapshot, price_paise_snapshot, qty, variant_id ),
      payments ( id, provider, provider_txn_id, state, amount_paise, created_at )
    `,
    )
    .eq('merchant_order_id', merchantOrderId)
    .maybeSingle();

  if (error) throw new Error(`getOrderDetail: ${error.message}`);
  return data;
}

// ─── products ─────────────────────────────────────────────────────────────────

export async function listProductsAdmin() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('products')
    .select('id, slug, name, price_paise, category, collection, active, image_url, variants ( id, size, stock_qty )')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`listProductsAdmin: ${error.message}`);

  return data.map((p) => {
    let rawImages = [];
    if (typeof p.image_url === 'string') {
      const trimmed = p.image_url.trim();
      if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
        try {
          rawImages = JSON.parse(trimmed);
        } catch {}
      } else if (trimmed.includes('\n')) {
        rawImages = trimmed.split('\n');
      } else {
        rawImages = [trimmed];
      }
    }
    const cleanImages = Array.isArray(rawImages) ? rawImages.map(s => String(s).trim()).filter(Boolean) : [];
    const primary = cleanImages[0] || p.image_url || '';

    return {
      ...p,
      image_url: primary,
      images: cleanImages.length > 0 ? cleanImages : [primary],
      totalStock: (p.variants ?? []).reduce((n, v) => n + v.stock_qty, 0),
    };
  });
}

export async function getProductAdmin(id) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('products')
    .select('*, variants ( id, size, sku, stock_qty )')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(`getProductAdmin: ${error.message}`);
  if (!data) return null;

  let rawImages = [];
  if (typeof data.image_url === 'string') {
    const trimmed = data.image_url.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        rawImages = JSON.parse(trimmed);
      } catch {}
    } else if (trimmed.includes('\n')) {
      rawImages = trimmed.split('\n');
    } else {
      rawImages = [trimmed];
    }
  }
  const cleanImages = Array.isArray(rawImages) ? rawImages.map(s => String(s).trim()).filter(Boolean) : [];

  return {
    ...data,
    images: cleanImages.length > 0 ? cleanImages : [data.image_url],
  };
}

// ─── coupons ──────────────────────────────────────────────────────────────────

export async function listCoupons() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`listCoupons: ${error.message}`);
  return data;
}

// ─── dashboard ────────────────────────────────────────────────────────────────

/** Statuses that represent money actually owed or received. */
const REVENUE_STATUSES = ['PAID', 'COD_CONFIRMED', 'FULFILLED'];

export async function getDashboardStats({ days = 30 } = {}) {
  const supabase = createServiceClient();
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  // Run all 4 queries in parallel to minimize round-trip latency
  const [
    { data: revenueRows, error: revErr },
    { data: lowStock, error: stockErr },
    { count: totalOrders },
    { data: items, error: itemsErr },
  ] = await Promise.all([
    supabase
      .from('orders')
      .select('total_paise, created_at, status')
      .in('status', REVENUE_STATUSES)
      .gte('created_at', since),
    supabase
      .from('variants')
      .select('id, size, stock_qty, product:products ( name, slug )')
      .lte('stock_qty', 5)
      .order('stock_qty', { ascending: true })
      .limit(20),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase
      .from('order_items')
      .select('name_snapshot, qty, order:orders!inner ( status, created_at )')
      .in('order.status', REVENUE_STATUSES)
      .gte('order.created_at', since)
      .limit(500),
  ]);

  if (revErr) throw new Error(`getDashboardStats revenue: ${revErr.message}`);
  if (stockErr) throw new Error(`getDashboardStats stock: ${stockErr.message}`);

  const revenuePaise = (revenueRows ?? []).reduce((sum, r) => sum + Number(r.total_paise), 0);

  const unitsByName = new Map();
  for (const it of items ?? []) {
    unitsByName.set(it.name_snapshot, (unitsByName.get(it.name_snapshot) ?? 0) + it.qty);
  }
  const bestSellers = [...unitsByName.entries()]
    .map(([name, units]) => ({ name, units }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);

  return {
    days,
    revenuePaise,
    orderCount: (revenueRows ?? []).length,
    totalOrders: totalOrders ?? 0,
    lowStock: lowStock ?? [],
    bestSellers,
  };
}
