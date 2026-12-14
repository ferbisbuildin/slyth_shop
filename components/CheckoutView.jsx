'use client';
import { useSite } from '@/components/providers/SiteProvider';
import React, { useRef, useState } from 'react';
import { CreditCard, Truck, Check, AlertTriangle, RefreshCw, ShoppingBag, ArrowRight } from 'lucide-react';
import { formatPrice } from '@/utils/format';
import { shippingPaise, taxPaise, giftWrapPaise } from '@/lib/shipping';
import { discountPaise } from '@/lib/money';

/**
 * Client-side mirrors of the rules in app/api/orders/route.js.
 *
 * These exist so the customer is told which field is wrong, inline, before the
 * request. Previously the form validated only "is it non-empty" and the server
 * rejected the result -- so a customer who typed the phone format the
 * placeholder itself suggested ("+91 98765 43210", 16 chars) was told "A valid
 * phone number is required" with no hint that 15 is the cap. These are a UX
 * affordance, not a security boundary: the server re-validates everything.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s]{7,15}$/;

/** Matches ADDRESS_FIELDS in the order route. */
const MAX_LEN = { name: 80, line1: 200, city: 80, pincode: 12 };

export default function CheckoutView({
  cartItems,
  appliedDiscount,
  onApplyCoupon,
  couponDropped = '',
  giftWrap,
  orderNote,
  onClearCart,
  onNavigate,
  onPlaceOrder,
}) {
  const { shipping: shippingRates, content } = useSite();
  // Address form states
  const [shippingName, setShippingName] = useState('');
  const [shippingEmail, setShippingEmail] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [shippingZip, setShippingZip] = useState('');

  const [billingSame, setBillingSame] = useState(true);

  // Payment/Shipping method states.
  // Card and UPI both run through PhonePe's hosted page, so there are no raw
  // card inputs here -- our origin must never see a PAN (PCI-DSS SAQ-A). Until
  // PhonePe credentials are live, COD is the working default.
  const [paymentSelection, setPaymentSelection] = useState('COD'); // COD | PHONEPE

  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [checkoutStatus, setCheckoutStatus] = useState('form'); // form, processing, success, failed
  const [generatedTracking, setGeneratedTracking] = useState('');
  const [placeError, setPlaceError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // What the server actually charged, for the confirmation screen. The receipt
  // used to show the client-computed total.
  const [chargedPaise, setChargedPaise] = useState(null);

  // Guards against a double-click creating two orders. See handlePlaceOrder.
  const inFlight = useRef(false);

  const cartSubtotal = React.useMemo(() => {
    return cartItems.reduce((total, item) => total + item.pricePaise * item.qty, 0);
  }, [cartItems]);

  // The server's own discount function, so the displayed discount and the
  // charged discount round identically.
  const discountAmount = React.useMemo(() => {
    if (appliedDiscount.type === 'percent') {
      return discountPaise(cartSubtotal, { type: 'PERCENT', value: appliedDiscount.value });
    }
    if (appliedDiscount.type === 'flat') {
      return discountPaise(cartSubtotal, { type: 'FIXED', value: appliedDiscount.value });
    }
    return 0;
  }, [cartSubtotal, appliedDiscount]);

  // Same rule the server uses, from the same module. The displayed total and
  // the charged total cannot drift apart.
  const shippingFee = React.useMemo(
    () => shippingPaise(cartSubtotal - discountAmount, shippingRates),
    [cartSubtotal, discountAmount, shippingRates],
  );

  const giftWrapFee = giftWrapPaise(giftWrap);
  const taxes = taxPaise(cartSubtotal - discountAmount);
  const cartTotal = Math.max(0, cartSubtotal - discountAmount + shippingFee + taxes + giftWrapFee);

  const handleCouponApply = async (e) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    const code = couponCode.trim().toUpperCase();
    if (!code) return;

    // Validate against the real coupons table, with the same rules priceCart
    // uses server-side, so the discount shown here is exactly the discount the
    // order is charged. No hardcoded codes.
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotalPaise: cartSubtotal }),
      });
      const data = await res.json();
      if (!data.valid) {
        setCouponError(data.error ?? 'That coupon is not valid.');
        return;
      }
      onApplyCoupon({ code: data.code, type: data.type, value: data.value });
      setCouponSuccess('Coupon applied.');
      setCouponCode('');
    } catch {
      setCouponError('Could not check that code. Try again.');
    }
  };

  /**
   * Validate every field the server will check, and return a per-field map.
   *
   * The server's rejections are generic by necessity ("A valid shipping address
   * is required") because it cannot know which field the customer got wrong.
   * Doing the same checks here is what turns a dead end into a fixable form.
   */
  const validateForm = () => {
    const next = {};

    if (!shippingName.trim()) next.name = 'Enter your full name.';
    else if (shippingName.trim().length > MAX_LEN.name) next.name = `Keep this under ${MAX_LEN.name} characters.`;

    // Email is required by the order endpoint and is the only way the customer
    // receives confirmation. It used to have no input at all: the form
    // synthesised `${phone}@guest.slyth.fit`, which for the placeholder's own
    // "+91 98765 43210" contains spaces and fails the server's email regex --
    // an unfixable dead end on a field that was never shown.
    if (!shippingEmail.trim()) next.email = 'Enter your email so we can send your order confirmation.';
    else if (!EMAIL_RE.test(shippingEmail.trim())) next.email = 'That does not look like a valid email address.';

    const phone = shippingPhone.trim();
    if (!phone) next.phone = 'Enter a phone number for delivery updates.';
    else if (!PHONE_RE.test(phone)) {
      next.phone = 'Use 7–15 characters: digits, spaces, + and - only.';
    }

    if (!shippingAddress.trim()) next.address = 'Enter your street address.';
    else if (shippingAddress.trim().length > MAX_LEN.line1) next.address = `Keep this under ${MAX_LEN.line1} characters.`;

    if (!shippingCity.trim()) next.city = 'Enter your city and state.';
    else if (shippingCity.trim().length > MAX_LEN.city) next.city = `Keep this under ${MAX_LEN.city} characters.`;

    if (!shippingZip.trim()) next.zip = 'Enter your postal code.';
    else if (shippingZip.trim().length > MAX_LEN.pincode) next.zip = `Keep this under ${MAX_LEN.pincode} characters.`;

    return next;
  };

  const handlePlaceOrder = async () => {
    // Synchronous in-flight latch. `checkoutStatus` is React state, so it does
    // not update until the next render -- a fast double-click fires two
    // handlers before the disabled attribute or the status guard can take
    // effect, creating two orders and decrementing stock twice. A ref changes
    // immediately.
    if (inFlight.current) return;

    const errors = validateForm();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      // Inline messages replace the native alert(), which named no field and
      // was unreadable on mobile where the form is scrolled away.
      setPlaceError('Please correct the highlighted fields.');
      return;
    }

    inFlight.current = true;
    setCheckoutStatus('processing');
    setPlaceError('');

    try {
      // onPlaceOrder is wired by CheckoutClient to POST /api/orders. It returns
      // { ok, merchantOrderId, totalPaise } or { ok: false, error } — a real
      // round-trip. For PhonePe it redirects the browser to the hosted page.
      const result = await onPlaceOrder({
        contact: { email: shippingEmail.trim(), phone: shippingPhone.trim() },
        shippingAddress: {
          name: shippingName.trim(),
          line1: shippingAddress.trim(),
          city: shippingCity.trim(),
          pincode: shippingZip.trim(),
        },
        paymentMethod: paymentSelection === 'COD' ? 'COD' : 'PHONEPE',
        couponCode: appliedDiscount.code || null,
        giftWrap,
        orderNote,
      });

      if (result?.ok) {
        if (result.isRedirect) {
          // Stay in processing state ("Securing Payment...") while the browser
          // redirects to PhonePe. Do not flash the success receipt.
          return;
        }
        setGeneratedTracking(result.merchantOrderId);
        // The server's total, not the locally computed one. The receipt must
        // show what was actually charged.
        setChargedPaise(
          typeof result.totalPaise === 'number' ? result.totalPaise : cartTotal,
        );
        setCheckoutStatus('success');
      } else {
        setPlaceError(result?.error ?? 'Something went wrong placing your order.');
        setCheckoutStatus('failed');
      }
    } catch {
      setPlaceError('Network error. Please check your connection and try again.');
      setCheckoutStatus('failed');
    } finally {
      inFlight.current = false;
    }
  };

  const handleRetryPayment = () => {
    // Back to the form with the error still visible, so the customer can see
    // what to change rather than re-submitting the same thing blind.
    setCheckoutStatus('form');
  };

  const handleSuccessDone = () => {
    onClearCart();
    onNavigate('home');
  };

  const formatVal = (v) => formatPrice(v);

  /** Inline error under a field. Nothing renders when the field is clean. */
  const FieldError = ({ name }) =>
    fieldErrors[name] ? (
      <p className="mt-1 text-label text-red-400 font-semibold">{fieldErrors[name]}</p>
    ) : null;

  /** Red border on an invalid field, so the eye lands on it. */
  const fieldClass = (name) =>
    `w-full rounded-xl border bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none ${
      fieldErrors[name] ? 'border-red-500/60' : 'border-white/10 focus:border-red-500/40'
    }`;

  // RENDER: Processing State
  if (checkoutStatus === 'processing') {
    return (
      <div className="mx-auto max-w-lg text-center py-20 px-4">
        <RefreshCw className="h-10 w-10 text-red-500 animate-spin mx-auto mb-4" />
        <h3 className="text-xl font-cinzel font-bold text-white uppercase tracking-widest">Securing Payment...</h3>
        <p className="text-xs text-zinc-500 mt-2">
          Verifying transaction records and generating shipment logs. Do not close or refresh this page.
        </p>
      </div>
    );
  }

  // RENDER: Success Receipt
  if (checkoutStatus === 'success') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center bg-[#050507]">
        <div className="rounded-panel border border-green-500/25 bg-green-500/5 p-8 sm:p-12 space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-400">
            <Check className="h-6 w-6" />
          </div>
          <div>
            <span className="font-cinzel text-label tracking-[0.3em] text-green-400 uppercase font-bold block mb-1">
              Order Confirmed
            </span>
            <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wider text-white">Thank You For Your Order</h2>
            <p className="mt-2 text-xs text-zinc-400 max-w-md mx-auto">
              {content.orderSuccessMessage} Save the reference below — it is how you track this order.
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-black/45 p-5 space-y-3 text-left">
            <div className="flex justify-between items-center text-xs text-zinc-400">
              <span>Tracking Number:</span>
              <strong className="text-white font-mono tracking-widest">{generatedTracking}</strong>
            </div>
            <div className="flex justify-between items-center text-xs text-zinc-400">
              <span>Estimated Delivery:</span>
              <span className="text-white font-semibold">3-5 business days</span>
            </div>
            <div className="flex justify-between items-center text-xs text-zinc-400">
              {/* COD is not paid yet -- calling it "Amount Paid" on a
                  cash-on-delivery order is simply wrong. */}
              <span>{paymentSelection === 'COD' ? 'Amount Due on Delivery:' : 'Amount Paid:'}</span>
              {/* The server's total, which includes gift wrap and the coupon as
                  actually applied -- not the figure this component computed. */}
              <span className="text-red-400 font-bold">
                {formatVal(chargedPaise ?? cartTotal)}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              // Carry the order id, or the customer lands on an empty lookup
              // form the moment after being shown their tracking number.
              onClick={() => onNavigate('tracking', { trackingNum: generatedTracking })}
              className="rounded-full bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
            >
              Track Order Status
            </button>
            <button
              type="button"
              onClick={handleSuccessDone}
              className="rounded-full border border-white/10 bg-white/5 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
            >
              Back to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RENDER: Failed / Error State
  if (checkoutStatus === 'failed') {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center bg-[#050507]">
        <div className="rounded-panel border border-red-500/40 bg-red-500/10 p-8 sm:p-12 space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-500">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
              Order Not Placed
            </span>
            <h2 className="font-gothic text-3xl uppercase tracking-wider text-white">Something Went Wrong</h2>
            {/* The actual reason. This screen used to hardcode "your banking
                gateway declined the transaction", so an out-of-stock item, a
                validation failure, or a network error all told the customer to
                call their bank. `placeError` was captured and never rendered. */}
            <p className="mt-2 text-sm text-white max-w-md mx-auto font-semibold">
              {placeError || 'We could not place your order. Please try again.'}
            </p>
            <p className="mt-2 text-xs text-zinc-500 max-w-md mx-auto">
              Your cart has been kept. Nothing has been charged.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleRetryPayment}
              className="w-full rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
            >
              Retry Payment Checkout
            </button>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="w-full rounded-full border border-white/10 bg-white/5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
            >
              Contact Support Desk
            </button>
          </div>
        </div>
      </div>
    );
  }

  // RENDER: Checkout Funnel Form
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Gateway
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Secure Checkout</h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Enter shipping addresses, select delivery speed, and enter payment credentials.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left Funnel Forms */}
        <div className="space-y-6">
          {/* Shipping Form */}
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
            <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
              1. Shipping Address
            </h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="ship-name" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Full Name</label>
                <input
                  id="ship-name"
                  type="text"
                  required
                  maxLength={MAX_LEN.name}
                  autoComplete="name"
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                  placeholder="Your full name"
                  aria-invalid={Boolean(fieldErrors.name)}
                  className={fieldClass('name')}
                />
                <FieldError name="name" />
              </div>

              {/* Email. The order endpoint requires one, and it is where the
                  confirmation goes. There was no input for this field at all. */}
              <div className="sm:col-span-2">
                <label htmlFor="ship-email" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Email Address</label>
                <input
                  id="ship-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={shippingEmail}
                  onChange={(e) => setShippingEmail(e.target.value)}
                  placeholder="name@email.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  className={fieldClass('email')}
                />
                <FieldError name="email" />
                <p className="mt-1 text-micro text-zinc-600">
                  Used to identify your order when you track it.
                </p>
              </div>

              <div>
                <label htmlFor="ship-phone" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Mobile Phone</label>
                <input
                  id="ship-phone"
                  type="tel"
                  required
                  maxLength={15}
                  autoComplete="tel"
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  placeholder="9876543210"
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className={fieldClass('phone')}
                />
                <FieldError name="phone" />
              </div>
              <div>
                <label htmlFor="ship-zip" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Postal Zip Code</label>
                <input
                  id="ship-zip"
                  type="text"
                  required
                  maxLength={MAX_LEN.pincode}
                  autoComplete="postal-code"
                  value={shippingZip}
                  onChange={(e) => setShippingZip(e.target.value)}
                  placeholder="e.g. 110001"
                  aria-invalid={Boolean(fieldErrors.zip)}
                  className={fieldClass('zip')}
                />
                <FieldError name="zip" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ship-address" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">Street Address</label>
                <input
                  id="ship-address"
                  type="text"
                  required
                  maxLength={MAX_LEN.line1}
                  autoComplete="address-line1"
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="House, Flat no, Street name, Area details"
                  aria-invalid={Boolean(fieldErrors.address)}
                  className={fieldClass('address')}
                />
                <FieldError name="address" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="ship-city" className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold">City / State</label>
                <input
                  id="ship-city"
                  type="text"
                  required
                  maxLength={MAX_LEN.city}
                  autoComplete="address-level2"
                  value={shippingCity}
                  onChange={(e) => setShippingCity(e.target.value)}
                  placeholder="e.g. New Delhi, Delhi"
                  aria-invalid={Boolean(fieldErrors.city)}
                  className={fieldClass('city')}
                />
                <FieldError name="city" />
              </div>
            </div>
          </div>

          {/* Billing Form */}
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold">
                2. Billing Details
              </h3>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={billingSame}
                  onChange={(e) => setBillingSame(e.target.checked)}
                  className="rounded border-white/10 bg-black/45 text-red-400 focus:ring-0"
                />
                <span className="text-label uppercase tracking-widest text-zinc-400">Same as shipping</span>
              </label>
            </div>

            {!billingSame && (
              // The separate-billing inputs were removed rather than left in
              // place: they were captured into state and then never included in
              // the order payload, and `orders` has no billing column. A form
              // that discards what the customer types is worse than not
              // offering it. Restore these together with a billing_address
              // column and a payload field, not before.
              <p className="text-xs text-zinc-400 animate-fade-in">
                A separate billing address is not supported yet — your order will
                be billed to the shipping address above.
              </p>
            )}
          </div>

          {/* Delivery & Payment Selection */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Delivery speed */}
            <div className="rounded-panel border border-white/8 bg-white/3 p-6 space-y-4">
              <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                3. Delivery Method
              </h3>
              <div className="space-y-3 text-xs sm:text-sm text-zinc-300">
                {/* One shipping tier. An express option existed but was never
                    sent to the server, so it was displayed and never charged —
                    the total shown diverged from the total billed. */}
                <div className="flex items-center justify-between rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-white">
                  <span className="flex items-center gap-2">
                    <Truck className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                    <span>Standard Shipping</span>
                  </span>
                  <span className="font-bold">
                    {shippingFee === 0 ? 'FREE' : formatPrice(shippingFee)}
                  </span>
                </div>
              </div>
            </div>

            {/* Payment Choice */}
            <div className="rounded-panel border border-white/8 bg-white/3 p-6 space-y-4">
              <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                4. Payment Selection
              </h3>
              <div className="space-y-3 text-xs sm:text-sm text-zinc-300">
                <label className={`flex items-center gap-2 rounded-xl border p-3 cursor-pointer transition ${
                  paymentSelection === 'PHONEPE' ? 'border-red-500/40 bg-red-500/10 text-white' : 'border-white/10 bg-white/3'
                }`}>
                  <input type="radio" name="payment" checked={paymentSelection === 'PHONEPE'} onChange={() => setPaymentSelection('PHONEPE')} className="text-red-400 focus:ring-0" />
                  <CreditCard className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                  <span>Card / UPI / Net Banking <span className="text-zinc-500">(via PhonePe)</span></span>
                </label>

                <label className={`flex items-center gap-2 rounded-xl border p-3 cursor-pointer transition ${
                  paymentSelection === 'COD' ? 'border-red-500/40 bg-red-500/10 text-white' : 'border-white/10 bg-white/3'
                }`}>
                  <input type="radio" name="payment" checked={paymentSelection === 'COD'} onChange={() => setPaymentSelection('COD')} className="text-red-400 focus:ring-0" />
                  <span>Cash On Delivery (COD)</span>
                </label>

                {paymentSelection === 'PHONEPE' && (
                  <p className="rounded-xl border border-white/8 bg-black/45 p-3 text-micro text-zinc-400">
                    You will be redirected to PhonePe to pay securely. We never see
                    your card or UPI details.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Place order */}
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
            {placeError && (
              <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-400">
                {placeError}
              </p>
            )}
            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={checkoutStatus === 'processing' || cartItems.length === 0}
              className="focus-ring flex w-full items-center justify-center gap-1.5 rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
              {checkoutStatus === 'processing'
                ? 'Placing your order…'
                : paymentSelection === 'COD'
                  ? <>Place Order <Check className="h-4 w-4" aria-hidden="true" /></>
                  : <>Pay {formatPrice(cartTotal)} <CreditCard className="h-4 w-4" aria-hidden="true" /></>}
            </button>
          </div>
        </div>

        {/* Right Details Summary Panel */}
        <div className="space-y-6 h-fit">
          <div className="rounded-panel border border-white/8 bg-white/3 p-6 space-y-4">
            <h3 className="text-base font-bold text-white uppercase tracking-wider pb-2 border-b border-white/8">
              Summary
            </h3>

            {/* List items */}
            <div className="space-y-3 overflow-y-auto max-h-48 pr-1">
              {cartItems.map((item) => (
                <div key={item.lineId} className="flex justify-between items-center text-xs text-zinc-400">
                  <span>
                    {item.name} <strong className="text-zinc-500">× {item.qty}</strong>
                  </span>
                  <span className="text-white font-semibold">{formatVal(item.pricePaise * item.qty)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-3 border-t border-white/5 text-xs text-zinc-400">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-white">{formatVal(cartSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-red-400">
                  <span>Coupon Discount</span>
                  <span>-{formatVal(discountAmount)}</span>
                </div>
              )}
              {giftWrap && (
                <div className="flex justify-between">
                  <span>Gift Wrapping Fee</span>
                  <span className="text-white">{formatVal(giftWrapFee)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping Fee</span>
                <span className="text-white">{shippingFee === 0 ? 'FREE' : formatVal(shippingFee)}</span>
              </div>
              <div className="flex justify-between">
                <span>GST Tax (5%)</span>
                <span className="text-white">{formatVal(taxes)}</span>
              </div>

              <div className="flex justify-between items-center text-sm font-bold text-white pt-3 border-t border-white/5">
                <span>Order Total</span>
                <span className="text-xl text-red-500 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.4)]">
                  {formatVal(cartTotal)}
                </span>
              </div>
            </div>

            {/* Coupons inside Checkout */}
            <form onSubmit={handleCouponApply} className="pt-2 border-t border-white/5">
              <label className="block text-micro uppercase tracking-wider text-zinc-400 mb-1.5 font-semibold">
                Promo Coupon Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Enter code"
                  className="flex-1 rounded-xl border border-white/10 bg-black/45 px-3 py-2 text-xs text-white outline-none focus:border-red-500/40"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-white px-3 py-2 text-label font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="mt-1 text-label text-red-400 font-semibold">{couponError}</p>}
                {couponDropped && !couponError && (
                  <p className="mt-1 text-label text-amber-400 font-semibold">{couponDropped}</p>
                )}
              {couponSuccess && <p className="mt-1 text-label text-green-400 font-semibold">{couponSuccess}</p>}
              {appliedDiscount.code && (
                <p className="mt-1 text-label text-zinc-400">
                  Active Code: <strong className="text-white">{appliedDiscount.code}</strong>
                </p>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
