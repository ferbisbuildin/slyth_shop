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

/**
 * Products for the admin list, optionally filtered.
 *
 * `status` is matched here rather than in the query because "out of stock" is a
 * property of the summed variants, not a column. `search` is matched in SQL so
 * the row count stays honest.
 */
export async function listProductsAdmin({ search = null, status = null } = {}) {
  const supabase = createServiceClient();
  let q = supabase
    .from('products')
    .select('id, slug, name, price_paise, category, collection, active, image_url, variants ( id, size, stock_qty )')
    .order('created_at', { ascending: false });

  if (status === 'live') q = q.eq('active', true);
  if (status === 'hidden') q = q.eq('active', false);

  if (search) {
    // The .or() argument is PostgREST filter grammar, not a value: commas,
    // dots and parens are structural, so a raw search term can inject extra
    // filter clauses. Strip every metacharacter and cap the length. Same
    // treatment as listOrders above.
    const safe = String(search).replace(/[^A-Za-z0-9@._\- ]/g, '').slice(0, 100);
    if (safe) q = q.or(`name.ilike.%${safe}%,category.ilike.%${safe}%,collection.ilike.%${safe}%`);
  }

  const { data, error } = await q;
  if (error) throw new Error(`listProductsAdmin: ${error.message}`);

  const rows = (data ?? []).map((p) => ({
    ...p,
    totalStock: (p.variants ?? []).reduce((n, v) => n + v.stock_qty, 0),
  }));

  return status === 'out' ? rows.filter((p) => p.totalStock === 0) : rows;
}

export async function getProductAdmin(id) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('products')
    .select('*, variants ( id, size, sku, stock_qty )')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(`getProductAdmin: ${error.message}`);
  return data;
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

  const [{ data: revenueRows, error: revErr }, { data: lowStock, error: stockErr }, { count: totalOrders }] =
    await Promise.all([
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
    ]);

  if (revErr) throw new Error(`getDashboardStats revenue: ${revErr.message}`);
  if (stockErr) throw new Error(`getDashboardStats stock: ${stockErr.message}`);

  const revenuePaise = (revenueRows ?? []).reduce((sum, r) => sum + Number(r.total_paise), 0);

  // Best sellers, by units shipped or owed. Computed from order_items joined to
  // the revenue-bearing orders.
  const { data: items } = await supabase
    .from('order_items')
    .select('name_snapshot, qty, order:orders!inner ( status, created_at )')
    .in('order.status', REVENUE_STATUSES)
    .gte('order.created_at', since);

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
