'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, AlertTriangle, RefreshCw } from 'lucide-react';

import { formatPrice } from '@/utils/format';

import { useCart } from './providers';
import { useSite } from './providers/SiteProvider';

/**
 * The outcome screen after PhonePe.
 *
 * Everything shown here was decided on the server, which asked PhonePe directly
 * (see the page component). This exists for two things the server cannot do:
 * clear the cart once the payment is genuinely confirmed, and keep checking
 * while the payment is still pending.
 *
 * A PENDING result is real and common -- UPI mandates and bank redirects can
 * take a minute to settle. Telling the customer "failed" during that window
 * makes them pay twice, so pending is its own state with a poll behind it.
 */
export default function PaymentReturnClient({
  merchantOrderId,
  status,
  totalPaise,
  paid,
  pending,
  reason,
}) {
  const { content } = useSite();
  const cart = useCart();
  const router = useRouter();
  const [polls, setPolls] = useState(0);

  useEffect(() => {
    // The cart was deliberately kept through the redirect in case the customer
    // abandoned the payment. Now that it is paid, it can go.
    if (paid) cart.clear();
    // cart.clear is stable; depending on `cart` would re-run this on every
    // cart state change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paid]);

  useEffect(() => {
    if (!pending || polls >= 5) return;
    // Re-render the server component, which re-asks PhonePe. Backs off rather
    // than hammering the gateway: 3s, 6s, 9s, 12s, 15s, then stop and let the
    // customer decide.
    const t = setTimeout(
      () => {
        setPolls((n) => n + 1);
        router.refresh();
      },
      3000 * (polls + 1),
    );
    return () => clearTimeout(t);
  }, [pending, polls, router]);

  if (paid) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-panel border border-green-500/25 bg-green-500/5 p-8 sm:p-12 space-y-6">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-500/10 text-green-400">
            <Check className="h-6 w-6" />
          </div>
          <div>
            <span className="font-cinzel text-label tracking-[0.3em] text-green-400 uppercase font-bold block mb-1">
              Payment Confirmed
            </span>
            <h1 className="font-gothic text-3xl md:text-5xl uppercase tracking-wider text-white">
              Thank You For Your Order
            </h1>
            <p className="mt-2 text-xs text-zinc-400">
              {content.orderSuccessMessage} Save the reference below — it is how you track this order.
            </p>
          </div>

          <div className="rounded-2xl border border-white/8 bg-black/45 p-5 space-y-3 text-left">
            <Row label="Order Reference" value={merchantOrderId} mono />
            <Row label="Amount Paid" value={formatPrice(totalPaise)} accent />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href={`/track?id=${encodeURIComponent(merchantOrderId)}`}
              className="rounded-full bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
            >
              Track Order
            </Link>
            <Link
              href="/shop"
              className="rounded-full border border-white/10 bg-white/5 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (pending) {
    return (
      <section className="mx-auto max-w-lg px-4 py-20 text-center">
        <RefreshCw className="mx-auto h-10 w-10 animate-spin text-red-500" />
        <h1 className="mt-6 font-gothic text-2xl uppercase tracking-wider text-white">
          Confirming your payment
        </h1>
        <p className="mt-3 text-sm text-zinc-400">
          Your bank has not confirmed this payment yet. This can take up to a
          minute — please do not pay again.
        </p>
        <p className="mt-4 text-xs text-zinc-600 font-mono tracking-widest">{merchantOrderId}</p>

        {polls >= 5 && (
          <p className="mt-6 text-xs text-amber-400">
            Still pending. Check this order on the tracking page shortly. If
            money left your account and the order has not confirmed within an
            hour, contact support with the reference above.
          </p>
        )}
      </section>
    );
  }

  // Failed, expired, or cancelled. The cart is deliberately left intact so the
  // customer can retry without rebuilding it.
  return (
    <section className="mx-auto max-w-lg px-4 py-16 text-center">
      <div className="rounded-panel border border-red-500/40 bg-red-500/10 p-8 sm:p-12 space-y-6">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-500/10 text-red-500">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-gothic text-3xl uppercase tracking-wider text-white">
            Payment Not Completed
          </h1>
          <p className="mt-2 text-sm text-white font-semibold">
            {reason === 'amount_mismatch'
              ? 'The amount confirmed by the gateway did not match your order. Nothing has been charged to you — please contact support.'
              : 'Your payment did not go through. You have not been charged.'}
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            Your cart has been kept, so you can try again.
          </p>
          <p className="mt-4 text-xs text-zinc-600 font-mono tracking-widest">{merchantOrderId}</p>
        </div>

        <div className="flex flex-col gap-2">
          <Link
            href="/checkout"
            className="rounded-full bg-red-600 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
          >
            Back to Checkout
          </Link>
          <Link
            href="/support"
            className="rounded-full border border-white/10 bg-white/5 py-3 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
          >
            Contact Support
          </Link>
        </div>
      </div>
    </section>
  );
}

function Row({ label, value, mono, accent }) {
  return (
    <div className="flex justify-between items-center text-xs text-zinc-400">
      <span>{label}:</span>
      <span
        className={`font-bold ${accent ? 'text-red-400' : 'text-white'} ${
          mono ? 'font-mono tracking-widest' : ''
        }`}
      >
        {value}
      </span>
    </div>
  );
}
