'use client';

import { useActionState, useState } from 'react';
import { PackageCheck, User, Award, RefreshCw, ChevronRight, Heart } from 'lucide-react';

import { formatPrice } from '@/utils/format';
import { updateProfileName } from '@/app/(shop)/account/actions';

/**
 * The customer's account.
 *
 * Everything here used to be invented: `initialOrders` held two fabricated
 * orders, the profile was hardcoded to "Vardaan Agarwal / vardaan@slyth.com",
 * and there were mock saved addresses and a mock saved Visa. Every signed-in
 * customer saw the same stranger's identity and order history.
 *
 * What remains is only what the database can actually answer: the real profile
 * from `profiles`, and real orders read under the user's own session (so RLS,
 * not this component, decides what they may see).
 *
 * Deliberately removed rather than re-implemented:
 *   - Saved cards. We are PCI SAQ-A precisely because card details never touch
 *     this origin; PhonePe's hosted page holds them. A "saved cards" screen
 *     here would either be a lie or a compliance problem.
 *   - Saved addresses. There is no addresses table; the form wrote to component
 *     state and lost everything on refresh.
 *   - Loyalty tier and points. There is no loyalty system, and showing someone
 *     "1,420 pts" they cannot spend is worse than showing nothing.
 */

const TABS = [
  { label: 'Overview', icon: <Award className="h-4 w-4" aria-hidden="true" /> },
  { label: 'Orders', icon: <PackageCheck className="h-4 w-4" aria-hidden="true" /> },
  { label: 'Profile', icon: <User className="h-4 w-4" aria-hidden="true" /> },
];

/** Customer-facing wording for an order status. */
const STATUS_LABEL = {
  CREATED: 'Awaiting payment',
  PENDING_PAYMENT: 'Awaiting payment',
  PAID: 'Confirmed',
  COD_CONFIRMED: 'Confirmed (Cash on Delivery)',
  FULFILLED: 'Dispatched',
  FAILED: 'Payment failed',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
};

const STATUS_TONE = {
  PAID: 'text-green-400',
  COD_CONFIRMED: 'text-green-400',
  FULFILLED: 'text-green-400',
  FAILED: 'text-red-400',
  EXPIRED: 'text-red-400',
  CANCELLED: 'text-red-400',
  REFUNDED: 'text-amber-400',
};

export default function AccountView({ profile, orders = [], onNavigate, onReorderItems, wishlistCount }) {
  const [activeTab, setActiveTab] = useState('Overview');
  const [profileState, profileAction, profilePending] = useActionState(updateProfileName, null);

  const displayName = profile?.fullName?.trim() || profile?.email?.split('@')[0] || 'Your account';

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Profile Hub
        </span>
        <h1 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Your Account</h1>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Review your orders and keep your details up to date.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-modal border border-white/8 bg-white/3 p-5 h-fit space-y-5">
          <div className="border-b border-white/5 pb-5">
            <p className="font-semibold text-white break-words">{displayName}</p>
            <span className="text-label tracking-widest text-zinc-500 break-all">{profile?.email}</span>
          </div>

          <nav className="space-y-1.5 text-xs sm:text-sm text-zinc-300">
            {TABS.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => setActiveTab(tab.label)}
                aria-current={activeTab === tab.label ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                  activeTab === tab.label
                    ? 'border border-red-500/40 bg-red-500/10 text-white font-semibold'
                    : 'border border-transparent text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {tab.icon}
                <span className="flex-1">{tab.label}</span>
                <ChevronRight className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
              </button>
            ))}
          </nav>
        </aside>

        <div className="space-y-6">
          {activeTab === 'Overview' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid gap-6 sm:grid-cols-2">
                <StatCard label="Orders Placed" value={String(orders.length)}>
                  {orders.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('Orders')}
                      className="text-xs text-red-400 hover:text-white uppercase tracking-wider font-semibold self-start"
                    >
                      View orders
                    </button>
                  )}
                </StatCard>

                <StatCard label="Wishlist Items" value={`${wishlistCount} Saved`}>
                  <button
                    type="button"
                    onClick={() => onNavigate('wishlist')}
                    className="flex items-center gap-1.5 text-xs text-red-400 hover:text-white uppercase tracking-wider font-semibold self-start"
                  >
                    <Heart className="h-3.5 w-3.5" aria-hidden="true" /> View wishlist
                  </button>
                </StatCard>
              </div>

              <div className="rounded-modal border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
                <h2 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                  Most Recent Order
                </h2>
                {orders.length === 0 ? (
                  <EmptyOrders onNavigate={onNavigate} />
                ) : (
                  <OrderRow order={orders[0]} onReorderItems={onReorderItems} onNavigate={onNavigate} />
                )}
              </div>
            </div>
          )}

          {activeTab === 'Orders' && (
            <div className="rounded-modal border border-white/8 bg-white/3 p-6 sm:p-8 space-y-5 animate-fade-in">
              <h2 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                Order History
              </h2>
              {orders.length === 0 ? (
                <EmptyOrders onNavigate={onNavigate} />
              ) : (
                <div className="space-y-5">
                  {orders.map((order) => (
                    <OrderRow
                      key={order.merchantOrderId}
                      order={order}
                      onReorderItems={onReorderItems}
                      onNavigate={onNavigate}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'Profile' && (
            <div className="rounded-modal border border-white/8 bg-white/3 p-6 sm:p-8 space-y-5 animate-fade-in">
              <h2 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                Profile Settings
              </h2>

              <form action={profileAction} className="space-y-4 max-w-md">
                <div>
                  <label
                    htmlFor="acct-name"
                    className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold"
                  >
                    Full Name
                  </label>
                  <input
                    id="acct-name"
                    name="fullName"
                    type="text"
                    required
                    maxLength={80}
                    defaultValue={profile?.fullName ?? ''}
                    className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                  />
                </div>

                <div>
                  <label
                    htmlFor="acct-email"
                    className="block text-label uppercase tracking-wider text-zinc-400 mb-1 font-semibold"
                  >
                    Email
                  </label>
                  {/* Read-only: changing a sign-in address needs a
                      re-verification flow, and a field that silently discards
                      what you type is worse than one that says it cannot. */}
                  <input
                    id="acct-email"
                    type="email"
                    value={profile?.email ?? ''}
                    readOnly
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-3.5 py-3 text-xs sm:text-sm text-zinc-500 outline-none cursor-not-allowed"
                  />
                  <p className="mt-1 text-micro text-zinc-600">
                    Contact support to change the email on your account.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={profilePending}
                  className="rounded-full bg-red-600 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {profilePending ? 'Saving…' : 'Save Changes'}
                </button>

                {profileState?.error && (
                  <p role="alert" className="text-label text-red-400 font-semibold">
                    {profileState.error}
                  </p>
                )}
                {profileState?.success && (
                  <p className="text-label text-green-400 font-semibold">{profileState.success}</p>
                )}
              </form>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function StatCard({ label, value, children }) {
  return (
    <div className="rounded-modal border border-white/8 bg-white/3 p-6 flex flex-col justify-between h-40">
      <div>
        <span className="text-label uppercase tracking-wider text-zinc-500 block">{label}</span>
        <p className="text-3xl font-bold text-white mt-2">{value}</p>
      </div>
      {children}
    </div>
  );
}

function EmptyOrders({ onNavigate }) {
  return (
    <div className="text-center py-8">
      <PackageCheck className="mx-auto h-10 w-10 text-zinc-700" aria-hidden="true" />
      <p className="mt-3 text-sm text-zinc-400">You have not placed any orders yet.</p>
      <button
        type="button"
        onClick={() => onNavigate('shop')}
        className="mt-5 rounded-full bg-red-600 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500"
      >
        Start Shopping
      </button>
    </div>
  );
}

function OrderRow({ order, onReorderItems, onNavigate }) {
  const reorderable = order.items.filter((i) => i.variantId);

  return (
    <div className="rounded-2xl border border-white/8 bg-black/30 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/5 pb-3">
        <div>
          <p className="font-mono text-label tracking-widest text-zinc-500 break-all">
            {order.merchantOrderId}
          </p>
          <p className="mt-1 text-xs text-zinc-400">
            {new Date(order.placedAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
        <div className="text-right">
          <p className={`text-xs font-bold uppercase ${STATUS_TONE[order.status] ?? 'text-zinc-400'}`}>
            {STATUS_LABEL[order.status] ?? order.status}
          </p>
          <p className="mt-1 text-sm font-bold text-white">{formatPrice(order.totalPaise)}</p>
        </div>
      </div>

      <div className="space-y-2">
        {order.items.map((item, idx) => (
          <div
            key={`${order.merchantOrderId}-${idx}`}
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

      {order.trackingNumber && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3 text-xs text-zinc-300 space-y-1">
          <p>
            <span className="text-zinc-500">Shipped via </span>
            <strong className="text-white">{order.courier}</strong>
          </p>
          <p>
            <span className="text-zinc-500">Tracking no. </span>
            <span className="font-mono text-white break-all select-all">{order.trackingNumber}</span>
          </p>
          {order.trackingUrl && (
            <a
              href={order.trackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block pt-1 font-semibold uppercase tracking-wider text-red-400 hover:text-white"
            >
              Track on courier site →
            </a>
          )}
        </div>
      )}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onNavigate('tracking', { trackingNum: order.merchantOrderId })}
          className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-label font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
        >
          Track
        </button>
        {reorderable.length > 0 && (
          <button
            type="button"
            onClick={() => onReorderItems(reorderable)}
            className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-label font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Reorder
          </button>
        )}
      </div>
    </div>
  );
}
