import 'server-only';

import { randomUUID } from 'node:crypto';

import { createServiceClient } from './supabase/server';
import { assertPaise, discountPaise, lineTotalPaise, orderTotalPaise } from './money';
import {
  shippingPaise as computeShipping,
  taxPaise as computeTax,
  giftWrapPaise as computeGiftWrap,
} from './shipping';

/**
 * Order creation and reads. Runs under the service-role key, so it bypasses RLS
 * and is the *only* place an order is written.
 *
 * The cardinal rule: never trust a price, discount, or total the client sends.
 * The browser says *what* to buy -- variant ids and quantities -- and this
 * module re-reads every price and stock level from the database and computes
 * the total server-side. A client that could set its own total would set it to
 * one paisa.
 *
 * The shipping and tax rules live in lib/shipping.js, imported by the checkout
 * UI too, so the total shown and the total charged cannot drift apart.
 */

/** merchantOrderId: PhonePe allows [A-Za-z0-9_-], max 63. We use ~28. */
function newMerchantOrderId() {
  return `SLYTH_${randomUUID().replace(/-/g, '').slice(0, 20)}`;
}

/**
 * Validate a cart against the database and compute the authoritative amounts.
 *
 * `items` is `[{ variantId, qty }]` from the client -- nothing else about them
 * is trusted. Returns the priced line items and the money breakdown, or throws
 * with a customer-safe message.
 */
export async function priceCart(items, { couponCode = null, giftWrap = false } = {}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const supabase = createServiceClient();

  // Re-read every variant the client named, joined to its product. One query,
  // so a cart cannot smuggle in a price by referencing a stale row.
  const variantIds = [...new Set(items.map((i) => i.variantId))];
  const { data: rows, error } = await supabase
    .from('variants')
    .select('id, size, sku, stock_qty, product:products ( id, name, price_paise, image_url, color, active )')
    .in('id', variantIds);

  if (error) throw new Error(`priceCart: ${error.message}`);

  const byId = new Map(rows.map((r) => [r.id, r]));
  const lines = [];

  for (const { variantId, qty } of items) {
    if (!Number.isInteger(qty) || qty < 1) {
      throw new Error('Invalid quantity in cart.');
    }
    const v = byId.get(variantId);
    if (!v || !v.product?.active) {
      throw new Error('An item in your cart is no longer available.');
    }
    if (v.stock_qty < qty) {
      throw new Error(`Only ${v.stock_qty} left of ${v.product.name} (${v.size}).`);
    }

    const unit = assertPaise(v.product.price_paise, 'price_paise');
    lines.push({
      variantId: v.id,
      productId: v.product.id,
      name: v.product.name,
      size: v.size,
      color: v.product.color,
      imageUrl: v.product.image_url,
      unitPricePaise: unit,
      qty,
      lineTotalPaise: lineTotalPaise(unit, qty),
    });
  }

  const subtotalPaise = lines.reduce((sum, l) => sum + l.lineTotalPaise, 0);

  // Coupon, re-validated server-side. A client-supplied discount is ignored.
  let discount = 0;
  let appliedCoupon = null;
  if (couponCode) {
    const { data: coupon } = await supabase
      .from('coupons')
      .select('code, type, value, min_order_paise, active, expires_at, max_redemptions, times_redeemed')
      .eq('code', couponCode)
      .maybeSingle();

    const usable =
      coupon &&
      coupon.active &&
      subtotalPaise >= coupon.min_order_paise &&
      (!coupon.expires_at || new Date(coupon.expires_at) > new Date()) &&
      // The usage limit. This read is advisory only -- it prices the cart
      // correctly for the common case, but two customers checking out at once
      // both see the same count. redeem_coupon (migration 0012) claims the
      // redemption atomically and is what actually enforces the cap.
      (coupon.max_redemptions == null ||
        Number(coupon.times_redeemed ?? 0) < Number(coupon.max_redemptions));

    if (usable) {
      discount = discountPaise(subtotalPaise, { type: coupon.type, value: Number(coupon.value) });
      appliedCoupon = coupon.code;
    }
    // A bad code is silently ignored rather than erroring: the UI validates it
    // separately, and a stale code should not block an otherwise-valid order.
  }

  const afterDiscount = subtotalPaise - discount;
  const shippingPaise = computeShipping(afterDiscount);
  const taxPaise = computeTax(afterDiscount);
  // Charged, not just flagged. The checkout used to add ₹99 to the total it
  // displayed while this function never priced it, so the customer was shown
  // one figure and billed another.
  const giftWrapFeePaise = computeGiftWrap(giftWrap);

  // `orders` has no gift-wrap column, and the total_is_consistent CHECK is
  // total = subtotal - discount + shipping. Tax already rides in the shipping
  // column for that reason; gift wrap joins it rather than silently breaking
  // the constraint.
  const totalPaise = orderTotalPaise({
    subtotalPaise,
    discountPaise: discount,
    shippingPaise: shippingPaise + taxPaise + giftWrapFeePaise,
  });

  return {
    lines,
    subtotalPaise,
    discountPaise: discount,
    shippingPaise,
    taxPaise,
    giftWrapFeePaise,
    totalPaise,
    appliedCoupon,
  };
}

/**
 * Create an order from a priced cart, inside a single transaction via an RPC.
 *
 * Writing the order, its items, and the stock decrement as separate statements
 * would let a crash between them leave stock decremented for an order that was
 * never recorded, or an order with no stock reserved. The `create_order` DB
 * function does all of it atomically -- see migration 0005.
 */
export async function createOrder({
  contact,
  shippingAddress,
  paymentMethod,
  priced,
  giftWrap = false,
  orderNote = '',
  userId = null,
}) {
  const supabase = createServiceClient();
  const merchantOrderId = newMerchantOrderId();

  const { data, error } = await supabase.rpc('create_order', {
    p_merchant_order_id: merchantOrderId,
    // Links the order to the buyer's account. Without this every order was
    // written with user_id null, so the "users read their own orders" RLS
    // policy matched nothing and order history was permanently empty.
    p_user_id: userId,
    p_email: contact.email,
    p_phone: contact.phone,
    p_payment_method: paymentMethod,
    p_subtotal_paise: priced.subtotalPaise,
    p_discount_paise: priced.discountPaise,
    // Must match exactly what priceCart put into totalPaise, or the
    // `total_is_consistent` CHECK (total = subtotal - discount + shipping)
    // fails and the whole create_order transaction rolls back. Tax and gift
    // wrap both ride in this column because `orders` has no separate column
    // for either -- omitting gift wrap here while including it in the total
    // made every gift-wrapped order fail to insert.
    p_shipping_paise: priced.shippingPaise + priced.taxPaise + priced.giftWrapFeePaise,
    p_total_paise: priced.totalPaise,
    p_coupon_code: priced.appliedCoupon,
    p_shipping_address: shippingAddress,
    p_order_note: orderNote,
    p_gift_wrap: giftWrap,
    p_items: priced.lines.map((l) => ({
      product_id: l.productId,
      variant_id: l.variantId,
      name_snapshot: l.name,
      size_snapshot: l.size,
      color_snapshot: l.color,
      image_url_snapshot: l.imageUrl,
      price_paise_snapshot: l.unitPricePaise,
      qty: l.qty,
    })),
  });

  if (error) {
    // Unique-violation on merchant_order_id is astronomically unlikely (uuid),
    // but out-of-stock raised inside the function reaches here as a normal error.
    //
    // The coupon claim is the other guarded failure: create_order increments
    // times_redeemed with the limit as a WHERE clause, so the customer who
    // loses a race for the last redemption lands here. Translated, because
    // "coupon SLYTH10 is no longer available" is a sentence and the raw
    // Postgres error is not.
    if (/coupon .* is no longer available/i.test(error.message ?? '')) {
      throw new Error('That coupon is no longer available. Remove it and try again.');
    }
    throw new Error(`createOrder: ${error.message}`);
  }

  return { orderId: data.order_id, merchantOrderId, totalPaise: priced.totalPaise };
}

/** An order by its merchantOrderId, with items. Service-role read. */
export async function getOrderByMerchantId(merchantOrderId) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items ( * ), payments ( state, provider_txn_id, amount_paise )')
    .eq('merchant_order_id', merchantOrderId)
    .maybeSingle();

  if (error) throw new Error(`getOrderByMerchantId: ${error.message}`);
  return data;
}

/**
 * Move an order to a new status, but only from an expected current status.
 *
 * The `WHERE status = expected` guard is what makes webhook replay and the
 * status-poll race safe: whichever arrives first flips PENDING_PAYMENT → PAID,
 * and the second finds nothing in that state and changes nothing. Returns true
 * if this call is the one that made the transition.
 */
export async function transitionOrderStatus(merchantOrderId, fromStatus, toStatus, patch = {}) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from('orders')
    .update({ status: toStatus, ...patch })
    .eq('merchant_order_id', merchantOrderId)
    .eq('status', fromStatus)
    .select('id')
    .maybeSingle();

  if (error) throw new Error(`transitionOrderStatus: ${error.message}`);
  return Boolean(data);
}
