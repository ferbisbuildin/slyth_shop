import 'server-only';

import { createSSRClient, getCurrentUser } from './supabase/ssr';

/**
 * Account reads for the signed-in customer.
 *
 * Deliberately uses the session-bound client, not the service role: the
 * "users read their own orders" policy from migration 0002 scopes on
 * `user_id = auth.uid()`, so RLS does the authorisation and a bug here cannot
 * return somebody else's orders. A service-role query would have to re-derive
 * that check by hand, and getting it wrong would be silent.
 *
 * This is why migration 0008 makes create_order write user_id: the policy was
 * correct all along, but every order was stored with a null owner, so it
 * matched nothing.
 */

/** The signed-in user's orders, newest first, with their items. */
export async function getMyOrders({ limit = 25 } = {}) {
  const user = await getCurrentUser();
  if (!user) return [];

  const supabase = await createSSRClient();
  const { data, error } = await supabase
    .from('orders')
    .select(
      `merchant_order_id, status, payment_method, total_paise, created_at,
       courier_name, tracking_number, tracking_url,
       order_items ( name_snapshot, size_snapshot, color_snapshot,
                     image_url_snapshot, price_paise_snapshot, qty, variant_id )`,
    )
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('[account] getMyOrders:', error.message);
    return [];
  }

  return (data ?? []).map((o) => ({
    merchantOrderId: o.merchant_order_id,
    status: o.status,
    paymentMethod: o.payment_method,
    totalPaise: Number(o.total_paise),
    placedAt: o.created_at,
    courier: o.courier_name,
    trackingNumber: o.tracking_number,
    trackingUrl: o.tracking_url,
    items: (o.order_items ?? []).map((i) => ({
      name: i.name_snapshot,
      size: i.size_snapshot,
      color: i.color_snapshot,
      image: i.image_url_snapshot,
      pricePaise: Number(i.price_paise_snapshot),
      qty: i.qty,
      variantId: i.variant_id,
    })),
  }));
}

/** The signed-in user's profile, or null. */
export async function getMyProfile() {
  const user = await getCurrentUser();
  if (!user) return null;

  const supabase = await createSSRClient();
  const { data } = await supabase
    .from('profiles')
    .select('id, email, full_name')
    .eq('id', user.id)
    .maybeSingle();

  return {
    id: user.id,
    // auth.users.email is the authoritative address; the profile copy can lag.
    email: user.email ?? data?.email ?? '',
    fullName: data?.full_name ?? '',
  };
}
