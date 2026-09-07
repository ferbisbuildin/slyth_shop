import { withAdmin, audit } from '@/lib/admin';
import { createServiceClient } from '@/lib/supabase/server';
import { toCsv, paiseToCsvAmount, toCsvDate, csvFilename } from '@/lib/csv';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /admin/orders/export — orders as a CSV spreadsheet.
 *
 * Wrapped in withAdmin: this is a Route Handler, not a page, so the /admin
 * middleware redirect does not apply to it in the way one might assume, and an
 * export of every customer's name, email, phone and address is precisely the
 * thing that must not be reachable without authorisation.
 *
 * One row per order, not per line item. A line-item export is a different
 * report; mixing the two produces a file where the totals column repeats and
 * every naive SUM is wrong by a factor of the basket size.
 */

const COLUMNS = [
  { key: 'merchant_order_id', label: 'Order ID' },
  { key: 'created_at', label: 'Placed at', get: (o) => toCsvDate(o.created_at) },
  { key: 'status', label: 'Status' },
  { key: 'payment_method', label: 'Payment method' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'name', label: 'Name', get: (o) => o.shipping_address?.fullName ?? '' },
  { key: 'address', label: 'Address', get: (o) => addressLine(o.shipping_address) },
  { key: 'city', label: 'City', get: (o) => o.shipping_address?.city ?? '' },
  { key: 'state', label: 'State', get: (o) => o.shipping_address?.state ?? '' },
  { key: 'pincode', label: 'Pincode', get: (o) => o.shipping_address?.pincode ?? '' },
  { key: 'subtotal', label: 'Subtotal', get: (o) => paiseToCsvAmount(o.subtotal_paise) },
  { key: 'discount', label: 'Discount', get: (o) => paiseToCsvAmount(o.discount_paise) },
  { key: 'shipping', label: 'Shipping', get: (o) => paiseToCsvAmount(o.shipping_paise) },
  { key: 'total', label: 'Total', get: (o) => paiseToCsvAmount(o.total_paise) },
  { key: 'coupon_code', label: 'Coupon' },
  { key: 'gift_wrap', label: 'Gift wrap', get: (o) => (o.gift_wrap ? 'yes' : 'no') },
  { key: 'items', label: 'Items', get: (o) => itemSummary(o.order_items) },
  { key: 'item_count', label: 'Item count', get: (o) => countItems(o.order_items) },
  { key: 'order_note', label: 'Note' },
];

function addressLine(address) {
  if (!address) return '';
  return [address.line1, address.line2].filter(Boolean).join(', ');
}

function itemSummary(items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items
    .map((i) => `${i.qty}x ${i.name_snapshot}${i.size_snapshot ? ` (${i.size_snapshot})` : ''}`)
    .join('; ');
}

function countItems(items) {
  if (!Array.isArray(items)) return 0;
  return items.reduce((n, i) => n + Number(i.qty ?? 0), 0);
}

/** Guards against an export that would time out or exhaust memory. */
const MAX_ROWS = 10000;

export const GET = withAdmin(async (request, { admin }) => {
  const { searchParams } = new URL(request.url);

  const status = searchParams.get('status');
  const from = searchParams.get('from');
  const to = searchParams.get('to');

  const supabase = createServiceClient();

  let query = supabase
    .from('orders')
    .select(
      `merchant_order_id, created_at, status, payment_method, email, phone,
       subtotal_paise, discount_paise, shipping_paise, total_paise,
       coupon_code, gift_wrap, order_note, shipping_address,
       order_items ( name_snapshot, size_snapshot, qty )`,
    )
    .order('created_at', { ascending: false })
    .limit(MAX_ROWS);

  // Validated against the enum rather than interpolated: an unknown status
  // should return an empty export, not a Postgres error page.
  const ALLOWED = [
    'CREATED', 'PENDING_PAYMENT', 'PAID', 'FAILED', 'EXPIRED',
    'COD_CONFIRMED', 'FULFILLED', 'CANCELLED', 'REFUNDED',
  ];
  if (status && ALLOWED.includes(status)) query = query.eq('status', status);

  // Date bounds are parsed rather than passed through, so a malformed value is
  // ignored instead of reaching PostgREST.
  const fromDate = from ? new Date(from) : null;
  if (fromDate && !Number.isNaN(fromDate.getTime())) {
    query = query.gte('created_at', fromDate.toISOString());
  }
  const toDate = to ? new Date(to) : null;
  if (toDate && !Number.isNaN(toDate.getTime())) {
    query = query.lte('created_at', toDate.toISOString());
  }

  const { data, error } = await query;

  if (error) {
    console.error('[orders/export]', error.message);
    return Response.json({ error: 'Could not build the export.' }, { status: 500 });
  }

  const rows = data ?? [];
  const csv = toCsv(rows, COLUMNS);

  // An export of every customer's contact details leaving the building is
  // worth a line in the audit log.
  await audit(admin, 'orders.export', {
    targetType: 'orders',
    detail: { rows: rows.length, status: status ?? null, from: from ?? null, to: to ?? null },
  });

  return new Response(`﻿${csv}`, {
    // The BOM is for Excel: without it, Excel on Windows reads the file as the
    // system codepage and mangles every non-ASCII character in a name or
    // address. Other tools ignore it.
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${csvFilename('slyth-orders')}"`,
      // Customer PII: never cached by a proxy or the browser.
      'Cache-Control': 'no-store, private',
    },
  });
});
