'use client';

import { useCallback, useEffect, useState } from 'react';
import { Search, Check, Package, Truck, AlertTriangle, XCircle } from 'lucide-react';

import { formatPrice } from '@/utils/format';

/**
 * Real order tracking.
 *
 * This component used to render a hardcoded `mockTrackResults` object -- two
 * fabricated orders, complete with a real-looking name and full postal address,
 * shipped in the client bundle to every visitor. A customer entering their
 * actual order reference was told no record existed and invited to "try
 * SLYTH-48291".
 *
 * It now calls POST /api/orders/lookup, which requires the order reference plus
 * the email on the order (or a signed-in owner), and returns only the fields
 * below -- never the street address or phone.
 */

/**
 * The milestones a customer understands, derived from our order status.
 *
 * The store has no carrier integration, so this does not invent courier scans
 * or timestamps it cannot know. It reflects the order's real state and says
 * nothing more.
 */
const FLOW = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'confirmed', label: 'Payment Confirmed' },
  { key: 'packed', label: 'Packed & Dispatched' },
  { key: 'delivered', label: 'Delivered' },
];

/** How far along `status` sits in FLOW, and whether it is a dead end. */
function progressFor(status) {
  switch (status) {
    case 'CREATED':
    case 'PENDING_PAYMENT':
      return { reached: 1, tone: 'pending', note: 'Waiting for payment confirmation.' };
    case 'PAID':
    case 'COD_CONFIRMED':
      return { reached: 2, tone: 'ok', note: 'Your order is confirmed and being prepared.' };
    case 'FULFILLED':
      return { reached: 3, tone: 'ok', note: 'Your order is on its way.' };
    case 'FAILED':
      return { reached: 1, tone: 'bad', note: 'Payment failed. This order was not placed.' };
    case 'EXPIRED':
      return { reached: 1, tone: 'bad', note: 'This order expired before payment completed.' };
    case 'CANCELLED':
      return { reached: 1, tone: 'bad', note: 'This order was cancelled.' };
    case 'REFUNDED':
      return { reached: 2, tone: 'bad', note: 'This order was refunded.' };
    default:
      return { reached: 1, tone: 'pending', note: '' };
  }
}

export default function TrackingView({ initialTrackingNum = '' }) {
  const [reference, setReference] = useState(initialTrackingNum);
  const [email, setEmail] = useState('');
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempted, setAttempted] = useState(false);

  const lookup = useCallback(async (ref, mail) => {
    setLoading(true);
    setError('');
    setOrder(null);
    setAttempted(true);

    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ merchantOrderId: ref.trim(), email: mail.trim() }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data.error ?? 'Could not find that order.');
        return;
      }
      setOrder(data.order);
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Arriving from the confirmation screen with ?id=... -- a signed-in owner is
  // matched without an email, so try immediately rather than showing an empty
  // form to someone who just placed the order.
  useEffect(() => {
    if (initialTrackingNum) lookup(initialTrackingNum, '');
  }, [initialTrackingNum, lookup]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (!reference.trim()) return;
    lookup(reference, email);
  };

  const progress = order ? progressFor(order.status) : null;

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Logistics
        </span>
        <h1 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Track Order</h1>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Enter the order reference shown when you placed your order, along with the
          email address you ordered with.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <form
            onSubmit={handleSearch}
            className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4"
          >
            <div>
              <label
                htmlFor="track-ref"
                className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold"
              >
                Order Reference
              </label>
              <input
                id="track-ref"
                type="text"
                required
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="SLYTH_XXXXXXXXXXXXXXXXXXXX"
                className="w-full rounded-full border border-white/10 bg-black/45 px-5 py-3.5 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
              />
            </div>

            <div>
              <label
                htmlFor="track-email"
                className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold"
              >
                Email On The Order
              </label>
              <input
                id="track-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full rounded-full border border-white/10 bg-black/45 px-5 py-3.5 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
              />
              <p className="mt-1 text-micro text-zinc-600">
                Not needed if you are signed in with the account that placed the order.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex items-center justify-center gap-1.5 rounded-full bg-red-600 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              {loading ? 'Looking up…' : 'Locate Order'}
            </button>

            {error && (
              <p role="alert" className="text-xs text-red-400 font-semibold">
                {error}
              </p>
            )}
          </form>

          {order && progress && (
            <div className="rounded-panel border border-white/8 bg-white/3 p-6 sm:p-8 space-y-6 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-4">
                <div>
                  <span className="text-label uppercase tracking-wider text-zinc-500 block">
                    Current Status
                  </span>
                  <h2 className="text-xl font-bold text-white uppercase mt-1">
                    {order.status.replace(/_/g, ' ')}
                  </h2>
                </div>
                <div className="text-right">
                  <span className="text-label uppercase tracking-wider text-zinc-500 block">
                    Order Total
                  </span>
                  <span className="text-sm font-semibold text-red-400 mt-1 block">
                    {formatPrice(order.totalPaise)}
                  </span>
                </div>
              </div>

              {progress.note && (
                <p
                  className={`flex items-start gap-2 text-xs ${
                    progress.tone === 'bad' ? 'text-red-400' : 'text-zinc-400'
                  }`}
                >
                  {progress.tone === 'bad' ? (
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Package className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  {progress.note}
                </p>
              )}

              {/* Milestones. Only what the order status actually tells us --
                  no invented courier scans or fabricated timestamps. */}
              {progress.tone !== 'bad' && (
                <ol className="relative pl-6 border-l-2 border-zinc-800 space-y-6 py-2 ml-4">
                  {FLOW.map((step, idx) => {
                    const done = idx < progress.reached;
                    return (
                      <li key={step.key} className="relative">
                        <span
                          className={`absolute -left-[31px] top-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 ${
                            done ? 'border-red-500 bg-red-500 text-white' : 'border-zinc-800 bg-[#09090c]'
                          }`}
                        >
                          {done && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                        </span>
                        <h3
                          className={`text-xs font-bold uppercase tracking-wider ${
                            done ? 'text-white' : 'text-zinc-500'
                          }`}
                        >
                          {step.label}
                        </h3>
                      </li>
                    );
                  })}
                </ol>
              )}

              <div className="space-y-3 border-t border-white/5 pt-4">
                <span className="text-label uppercase tracking-wider text-zinc-500 block">Items</span>
                {order.items.map((item, idx) => (
                  <div
                    key={`${item.name}-${item.size}-${idx}`}
                    className="flex justify-between items-center text-xs text-zinc-400"
                  >
                    <span>
                      {item.name}
                      {item.size ? <span className="text-zinc-600"> · {item.size}</span> : null}
                      <strong className="text-zinc-500"> × {item.qty}</strong>
                    </span>
                    <span className="text-white font-semibold">
                      {formatPrice(item.pricePaise * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {order && (
          <aside className="rounded-panel border border-white/8 bg-white/3 p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold text-white uppercase tracking-wider pb-2 border-b border-white/8">
              Shipment Details
            </h2>
            <dl className="space-y-4 text-xs text-zinc-400">
              <Detail label="Order Reference">
                <span className="font-mono tracking-widest break-all">{order.merchantOrderId}</span>
              </Detail>
              {order.recipientName && <Detail label="Recipient">{order.recipientName}</Detail>}
              {/* City and state only -- a tracking page has no reason to render
                  a full street address, and a shared link should not leak one. */}
              {(order.shippingCity || order.shippingState) && (
                <Detail label="Destination">
                  {[order.shippingCity, order.shippingState].filter(Boolean).join(', ')}
                </Detail>
              )}
              {order.trackingNumber && (
                <>
                  <Detail label="Courier">{order.courier}</Detail>
                  <Detail label="Tracking Number">
                    <span className="font-mono break-all select-all text-white">{order.trackingNumber}</span>
                  </Detail>
                  {order.trackingUrl && (
                    <Detail label="Live Tracking">
                      <a
                        href={order.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-red-400 hover:text-white"
                      >
                        Track on courier site →
                      </a>
                    </Detail>
                  )}
                </>
              )}
              <Detail label="Payment">
                {order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid online'}
              </Detail>
              <Detail label="Placed">
                {new Date(order.placedAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </Detail>
            </dl>

            <p className="flex items-start gap-2 border-t border-white/5 pt-4 text-micro text-zinc-500">
              <Truck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Once shipped, copy the tracking number and follow the courier link for live updates.
            </p>
          </aside>
        )}
      </div>

      {!order && !loading && attempted && error && (
        <p className="mt-6 flex items-center gap-2 text-xs text-zinc-500">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          Check the reference from your order confirmation, or contact support.
        </p>
      )}
    </section>
  );
}

function Detail({ label, children }) {
  return (
    <div className="space-y-1">
      <dt className="text-micro uppercase tracking-wider text-zinc-500">{label}</dt>
      <dd className="text-white leading-relaxed">{children}</dd>
    </div>
  );
}
