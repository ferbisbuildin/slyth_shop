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

export const FREE_SHIPPING_THRESHOLD_PAISE = 400000; // ₹4,000
export const SHIPPING_FEE_PAISE = 4900; // ₹49
export const GST_RATE = 0.05;

/**
 * Shipping charged on an after-discount subtotal. Free at or above the
 * threshold -- `>=`, matching the server, so ₹4,000 exactly ships free.
 */
export function shippingPaise(afterDiscountPaise) {
  if (afterDiscountPaise <= 0) return 0;
  return afterDiscountPaise >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : SHIPPING_FEE_PAISE;
}

/** GST on an after-discount subtotal. Math.round keeps it integer paise. */
export function taxPaise(afterDiscountPaise) {
  return Math.round(Math.max(0, afterDiscountPaise) * GST_RATE);
}
