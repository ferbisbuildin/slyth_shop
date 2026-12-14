/**
 * The one definition of order money rules, shared by the checkout UI and the
 * server that actually prices the order.
 *
 * These constants used to be duplicated in lib/orders.js, components/CartView
 * and components/CheckoutView, and they had drifted: the UI charged ₹149
 * shipping while the server charged ₹49, and the free-shipping threshold used a
 * strict `>` in the UI but `>=` on the server. The customer saw one total and
 * was charged another. A single import removes the possibility.
 *
 * All values are integer paise. No client of this module divides by 100.
 */

// Defaults only; admins override both from Site Settings (site_settings.shipping).
export const FREE_SHIPPING_THRESHOLD_PAISE = 400000; // ₹4,000
export const SHIPPING_FEE_PAISE = 4900; // ₹49
export const GST_RATE = 0.05;

/**
 * Gift wrap, charged per order rather than per item.
 *
 * This lived as a literal in CartView and CheckoutView, where it was added to
 * the total the customer saw -- while priceCart never charged it. The customer
 * was shown "+ ₹99" and billed without it. Same class of drift as the ₹149/₹49
 * shipping bug this module was created to end, so it belongs here too, and
 * lib/orders.js now prices it from this constant.
 */
export const GIFT_WRAP_PAISE = 9900; // ₹99

/** Gift-wrap charge for an order. Boolean in, paise out. */
export function giftWrapPaise(giftWrap) {
  return giftWrap ? GIFT_WRAP_PAISE : 0;
}

/**
 * Shipping charged on an after-discount subtotal. Free at or above the
 * threshold -- `>=`, matching the server, so ₹4,000 exactly ships free.
 */
export function shippingPaise(
  afterDiscountPaise,
  { thresholdPaise = FREE_SHIPPING_THRESHOLD_PAISE, feePaise = SHIPPING_FEE_PAISE } = {},
) {
  if (afterDiscountPaise <= 0) return 0;
  return afterDiscountPaise >= thresholdPaise ? 0 : feePaise;
}

/** GST on an after-discount subtotal. Math.round keeps it integer paise. */
export function taxPaise(afterDiscountPaise) {
  return Math.round(Math.max(0, afterDiscountPaise) * GST_RATE);
}
