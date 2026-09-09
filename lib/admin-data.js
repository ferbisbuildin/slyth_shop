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

/**
 * Orders, newest first, one page at a time.
 *
 * Returns { rows, total, page, pageSize, pageCount } rather than a bare array:
 * the caller needs the total to render "page 2 of 9", and getting it in the
 * same round trip (count: 'exact') costs nothing extra.
 */
export async function listOrders({
  status = null,
  search = null,
  page = 1,
  pageSize = 50,
} = {}) {
  const supabase = createServiceClient();

  const size = Math.min(Math.max(Number(pageSize) || 50, 1), 200);
  const current = Math.max(Number(page) || 1, 1);
  const from = (current - 1) * size;

  let q = supabase
    .from('orders')
    .select(
      'id, merchant_order_id, email, phone, status, payment_method, total_paise, created_at',
      { count: 'exact' },
    )
    .order('created_at', { ascending: false })
    .range(from, from + size - 1);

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

  const { data, error, count } = await q;
  if (error) throw new Error(`listOrders: ${error.message}`);

  const total = count ?? 0;
  return {
    rows: data ?? [],
    total,
    page: current,
    pageSize: size,
    pageCount: Math.max(1, Math.ceil(total / size)),
  };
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
export async function listProductsAdmin({
  search = null,
  status = null,
  page = 1,
  pageSize = 50,
} = {}) {
  const supabase = createServiceClient();

  const size = Math.min(Math.max(Number(pageSize) || 50, 1), 200);
  const current = Math.max(Number(page) || 1, 1);

  let q = supabase
    .from('products')
    .select(
      'id, slug, name, price_paise, category, collection, active, image_url, variants ( id, size, stock_qty )',
      { count: 'exact' },
    )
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

  // "Out of stock" is a property of the summed variants, not a column, so it
  // cannot be paged in SQL: the database does not know which rows qualify.
  // That branch fetches a bounded set and pages in memory; the others page
  // properly in the query, which is what the common case wants.
  const inMemory = status === 'out';
  const from = (current - 1) * size;

  if (!inMemory) q = q.range(from, from + size - 1);
  else q = q.limit(2000);

  const { data, error, count } = await q;
  if (error) throw new Error(`listProductsAdmin: ${error.message}`);

  const mapped = (data ?? []).map((p) => ({
    ...p,
    totalStock: (p.variants ?? []).reduce((n, v) => n + v.stock_qty, 0),
  }));

  if (!inMemory) {
    const total = count ?? 0;
    return {
      rows: mapped,
      total,
      page: current,
      pageSize: size,
      pageCount: Math.max(1, Math.ceil(total / size)),
    };
  }

  const filtered = mapped.filter((p) => p.totalStock === 0);
  const total = filtered.length;
  return {
    rows: filtered.slice(from, from + size),
    total,
    page: current,
    pageSize: size,
    pageCount: Math.max(1, Math.ceil(total / size)),
  };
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

// ─── audit log ────────────────────────────────────────────────────────────────

/**
 * The admin audit log, newest first.
 *
 * Every privileged mutation has been writing a row here since migration 0006,
 * but nothing ever read them back -- an audit trail nobody can see is a
 * compliance artefact, not a control. Indexed on created_at desc and on
 * (target_type, target_id), which is what these filters use.
 */
export async function listAuditLog({
  action = null,
  actorEmail = null,
  targetType = null,
  targetId = null,
  page = 1,
  pageSize = 50,
} = {}) {
  const supabase = createServiceClient();

  const size = Math.min(Math.max(Number(pageSize) || 50, 1), 200);
  const current = Math.max(Number(page) || 1, 1);
  const from = (current - 1) * size;

  let q = supabase
    .from('admin_audit_log')
    .select('id, actor_id, actor_email, action, target_type, target_id, detail, created_at', {
      count: 'exact',
    })
    .order('created_at', { ascending: false })
    .range(from, from + size - 1);

  // Matched exactly rather than by pattern: an action is a fixed token like
  // 'order.refund', so ilike would only invite metacharacters into the filter.
  if (action) q = q.eq('action', action);
  if (targetType) q = q.eq('target_type', targetType);
  if (targetId) q = q.eq('target_id', String(targetId));

  if (actorEmail) {
    // Same sanitising as listOrders: the .or()/ilike argument is PostgREST
    // filter grammar, and an unescaped comma or paren changes its meaning.
    const safe = String(actorEmail).replace(/[^A-Za-z0-9@._\- ]/g, '').slice(0, 100);
    if (safe) q = q.ilike('actor_email', `%${safe}%`);
  }

  const { data, error, count } = await q;
  if (error) throw new Error(`listAuditLog: ${error.message}`);

  const total = count ?? 0;
  return {
    rows: data ?? [],
    total,
    page: current,
    pageSize: size,
    pageCount: Math.max(1, Math.ceil(total / size)),
  };
}

/** The distinct actions present in the log, for the filter dropdown. */
export async function listAuditActions() {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('admin_audit_log')
    .select('action')
    .order('action', { ascending: true })
    .limit(1000);

  if (error) throw new Error(`listAuditActions: ${error.message}`);
  return [...new Set((data ?? []).map((r) => r.action))].sort();
}

// ─── customers ────────────────────────────────────────────────────────────────

/**
 * Customers, derived from orders rather than from `profiles`.
 *
 * Deliberate: checkout is open to guests, so `profiles` holds only the people
 * who created an account and would miss anyone who bought without one. The
 * orders table is the real customer list, keyed by email.
 *
 * Aggregated in JavaScript over a bounded window rather than in SQL, because
 * PostgREST cannot express GROUP BY without a database view. If this becomes
 * slow the fix is a view, not a bigger fetch.
 */
export async function listCustomers({ search = null, limit = 5000 } = {}) {
  const supabase = createServiceClient();

  let q = supabase
    .from('orders')
    .select('email, phone, status, total_paise, created_at, shipping_address, user_id')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (search) {
    const safe = String(search).replace(/[^A-Za-z0-9@._\- ]/g, '').slice(0, 100);
    if (safe) q = q.or(`email.ilike.%${safe}%,phone.ilike.%${safe}%`);
  }

  const { data, error } = await q;
  if (error) throw new Error(`listCustomers: ${error.message}`);

  // Only orders that represent money owed or received count towards a
  // customer's spend. Counting a FAILED or CANCELLED order would inflate every
  // total and make the "top customers" view meaningless.
  const EARNING = ['PAID', 'COD_CONFIRMED', 'FULFILLED'];

  const byEmail = new Map();

  for (const order of data ?? []) {
    const key = order.email?.toLowerCase();
    if (!key) continue;

    let row = byEmail.get(key);
    if (!row) {
      row = {
        email: order.email,
        name: order.shipping_address?.fullName ?? '',
        phone: order.phone ?? '',
        hasAccount: Boolean(order.user_id),
        orderCount: 0,
        paidCount: 0,
        spentPaise: 0,
        firstOrderAt: order.created_at,
        lastOrderAt: order.created_at,
      };
      byEmail.set(key, row);
    }

    row.orderCount += 1;
    if (EARNING.includes(order.status)) {
      row.paidCount += 1;
      row.spentPaise += Number(order.total_paise);
    }
    // Rows arrive newest first, so the last one seen is the earliest.
    row.firstOrderAt = order.created_at;
    row.hasAccount = row.hasAccount || Boolean(order.user_id);
    if (!row.name && order.shipping_address?.fullName) {
      row.name = order.shipping_address.fullName;
    }
  }

  return [...byEmail.values()].sort((a, b) => b.spentPaise - a.spentPaise);
}
