import React, { useState } from 'react';
import { PackageCheck, MapPin, CreditCard, Bell, ChevronRight, User, Award, ExternalLink, RefreshCw } from 'lucide-react';
import { formatPrice } from '../utils/format';
import userAvatar from '../assets/user_avatar.png';
import slythOriginal from '../assets/slyth_original.png';
import liftersClub from '../assets/lifters_club.png';
import ridersClub from '../assets/riders_club.png';

const initialOrders = [
  {
    id: '1024',
    date: '2026-06-15',
    status: 'Delivered',
    total: 3499,
    items: [{ id: 2, name: 'Iron Club Heavy Hoodie', price: 3499, image: liftersClub, qty: 1 }],
  },
  {
    id: '1021',
    date: '2026-05-22',
    status: 'Delivered',
    total: 3598,
    items: [
      { id: 1, name: 'Snakeprint Oversized Tee', price: 1899, image: slythOriginal, qty: 1 },
      { id: 3, name: 'Riders Club Relaxed Tee', price: 1699, image: ridersClub, qty: 1 },
    ],
  },
];

export default function AccountView({ onNavigate, onReorderItems, wishlistCount, currency }) {
  const [activeSubTab, setActiveSubTab] = useState('Dashboard');
  const [orders, setOrders] = useState(initialOrders);

  // Profile forms
  const [profName, setProfName] = useState('Vardaan Agarwal');
  const [profEmail, setProfEmail] = useState('vardaan@slyth.com');
  const [profMsg, setProfMsg] = useState('');

  // Address forms
  const [addresses, setAddresses] = useState([
    { id: 1, primary: true, name: 'Vardaan Agarwal', text: 'C-24, Sector 62, Noida, Uttar Pradesh - 201301', phone: '+91 98765 43210' },
  ]);
  const [newAddrText, setNewAddrText] = useState('');
  const [newAddrPhone, setNewAddrPhone] = useState('');

  // Cards state
  const [cards, setCards] = useState([
    { id: 1, brand: 'Visa', last4: '4829', holder: 'VARDAAN AGARWAL' },
  ]);
  const [newCardNo, setNewCardNo] = useState('');
  const [newCardHolder, setNewCardHolder] = useState('');

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    setProfMsg('Profile details updated successfully!');
    setTimeout(() => setProfMsg(''), 4000);
  };

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!newAddrText) return;
    setAddresses((prev) => [
      ...prev,
      { id: Date.now(), primary: false, name: profName, text: newAddrText, phone: newAddrPhone },
    ]);
    setNewAddrText('');
    setNewAddrPhone('');
  };

  const handleAddCard = (e) => {
    e.preventDefault();
    if (newCardNo.length < 4) return;
    setCards((prev) => [
      ...prev,
      { id: Date.now(), brand: 'Mastercard', last4: newCardNo.slice(-4), holder: newCardHolder.toUpperCase() },
    ]);
    setNewCardNo('');
    setNewCardHolder('');
  };

  const handleReorder = (orderItems) => {
    onReorderItems(orderItems);
    alert('Items from this order have been added back to your cart!');
    onNavigate('cart');
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-[10px] tracking-[0.35em] text-red-400 uppercase font-bold block mb-1">
          Profile Hub
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">User Account</h2>
        <p className="mt-2 text-sm text-zinc-500 max-w-xl">
          Manage shipping profiles, check loyalty tiers, view order tracking logs, and update credentials.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Navigation Sidebar */}
        <aside className="rounded-[2rem] border border-white/8 bg-white/3 p-5 h-fit space-y-5">
          <div className="flex items-center gap-4 border-b border-white/5 pb-5">
            <div className="relative">
              <img src={userAvatar} alt="Avatar" className="h-14 w-14 rounded-full border border-white/10 object-cover" />
              <span className="absolute bottom-0 right-0 h-4 w-4 rounded-full border-2 border-[#09090c] bg-red-500"></span>
            </div>
            <div>
              <p className="font-semibold text-white truncate max-w-[140px]">{profName}</p>
              <span className="text-[10px] tracking-widest text-zinc-500 uppercase">Slyth VIP</span>
            </div>
          </div>

          <div className="space-y-1.5 text-xs sm:text-sm text-zinc-300">
            {[
              { label: 'Dashboard', icon: <Award className="h-4 w-4" /> },
              { label: 'Profile Settings', icon: <User className="h-4 w-4" /> },
              { label: 'Delivery Addresses', icon: <MapPin className="h-4 w-4" /> },
              { label: 'Order History', icon: <PackageCheck className="h-4 w-4" /> },
              { label: 'Saved Cards', icon: <CreditCard className="h-4 w-4" /> },
              { label: 'Notifications', icon: <Bell className="h-4 w-4" /> },
            ].map((sub) => (
              <button
                key={sub.label}
                type="button"
                onClick={() => setActiveSubTab(sub.label)}
                className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition ${
                  activeSubTab === sub.label
                    ? 'border border-red-500/30 bg-red-500/10 text-white font-semibold'
                    : 'border border-transparent text-zinc-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                {sub.icon}
                <span className="flex-1">{sub.label}</span>
                <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
              </button>
            ))}
          </div>
        </aside>

        {/* Dynamic Inner Tab View */}
        <div className="space-y-6">
          {/* TAB: Dashboard */}
          {activeSubTab === 'Dashboard' && (
            <div className="space-y-6 animate-fade-in">
              {/* Loyalty Tier widgets */}
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-[2rem] border border-white/8 bg-white/3 p-6 flex flex-col justify-between h-40">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">Active Tier</span>
                    <h4 className="text-2xl font-bold font-gothic text-red-500 filter drop-shadow-[0_0_10px_rgba(239,68,68,0.4)] uppercase mt-2">
                      SILVER ATHLETE
                    </h4>
                  </div>
                  <p className="text-[11px] text-zinc-400">Unlock Bronze and Gold tiers by securing drop orders.</p>
                </div>

                <div className="rounded-[2rem] border border-white/8 bg-white/3 p-6 flex flex-col justify-between h-40">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">Loyalty Points</span>
                    <h4 className="text-3xl font-bold text-white mt-2">1,420 <span className="text-xs text-zinc-500">pts</span></h4>
                  </div>
                  <div className="space-y-1">
                    <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                      <div className="h-full bg-red-500" style={{ width: '71%' }}></div>
                    </div>
                    <span className="text-[10px] text-zinc-500 block text-right">580 pts to next level</span>
                  </div>
                </div>

                <div className="rounded-[2rem] border border-white/8 bg-white/3 p-6 flex flex-col justify-between h-40">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">Wishlist Items</span>
                    <h4 className="text-3xl font-bold text-white mt-2">{wishlistCount} Saved</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('wishlist')}
                    className="text-xs text-red-400 hover:text-white uppercase tracking-wider font-semibold self-start"
                  >
                    View wishlist
                  </button>
                </div>
              </div>

              {/* Quick links & summary */}
              <div className="rounded-[2rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
                <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                  Recent Activities & Rewards
                </h3>
                <div className="space-y-3 text-xs text-zinc-400 leading-relaxed">
                  <div className="flex gap-2 items-start">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500 mt-1.5"></span>
                    <p>Verified Voucher Unlocked: Code <strong className="text-white">SLYTHVIP10</strong> ready. Use at checkout for 10% off.</p>
                  </div>
                  <div className="flex gap-2 items-start">
                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-700 mt-1.5"></span>
                    <p>Order #1024 delivered successfully on June 18. Reorder drop pieces quickly in Order History tab.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Profile Settings */}
          {activeSubTab === 'Profile Settings' && (
            <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-5 animate-fade-in">
              <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                Profile Credentials
              </h3>
              {profMsg && (
                <div className="rounded-2xl border border-green-500/25 bg-green-500/10 px-4 py-3 text-xs text-green-200">
                  {profMsg}
                </div>
              )}
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">User Name</label>
                    <input
                      type="text"
                      required
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Email Address</label>
                    <input
                      type="email"
                      required
                      value={profEmail}
                      onChange={(e) => setProfEmail(e.target.value)}
                      className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Change Password</label>
                    <input
                      type="password"
                      placeholder="••••••••••••"
                      className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="rounded-full bg-red-600 px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500"
                >
                  Save Settings
                </button>
              </form>
            </div>
          )}

          {/* TAB: Delivery Addresses */}
          {activeSubTab === 'Delivery Addresses' && (
            <div className="space-y-6 animate-fade-in">
              <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
                <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                  Saved Address Profiles
                </h3>
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="rounded-2xl border border-white/8 bg-black/25 p-4 relative flex justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-white text-xs">{addr.name}</strong>
                          {addr.primary && (
                            <span className="rounded bg-red-500/10 border border-red-500/20 text-[9px] uppercase tracking-wider text-red-300 px-1.5 py-0.5">
                              Primary
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400 mt-2 leading-relaxed">{addr.text}</p>
                        <p className="text-[10px] text-zinc-500 mt-1">Phone: {addr.phone}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add address form */}
              <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
                <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold">Add Address Profile</h3>
                <form onSubmit={handleAddAddress} className="space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Street Details</label>
                    <input
                      type="text"
                      required
                      value={newAddrText}
                      onChange={(e) => setNewAddrText(e.target.value)}
                      placeholder="e.g. C-24 Noida Uttar Pradesh"
                      className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Contact Phone</label>
                    <input
                      type="tel"
                      value={newAddrPhone}
                      onChange={(e) => setNewAddrPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
                  >
                    Add Address
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: Order History */}
          {activeSubTab === 'Order History' && (
            <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4 animate-fade-in">
              <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                Order History Records
              </h3>

              {orders.length === 0 ? (
                <p className="text-xs text-zinc-500">No order history found.</p>
              ) : (
                <div className="space-y-4">
                  {orders.map((ord) => (
                    <div key={ord.id} className="rounded-2xl border border-white/8 bg-black/25 p-4 sm:p-5 space-y-4">
                      {/* Top stats info */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-3 text-xs text-zinc-400">
                        <div>
                          <span>Order ID: </span>
                          <strong className="text-white">#{ord.id}</strong>
                        </div>
                        <div>
                          <span>Date: </span>
                          <strong className="text-white">{ord.date}</strong>
                        </div>
                        <div>
                          <span>Status: </span>
                          <span className="rounded-full bg-green-500/10 border border-green-500/20 px-2 py-0.5 text-[9px] uppercase tracking-wider text-green-300">
                            {ord.status}
                          </span>
                        </div>
                      </div>

                      {/* Items */}
                      <div className="space-y-3">
                        {ord.items.map((item, idx) => (
                          <div key={idx} className="flex gap-4 items-center justify-between">
                            <div className="flex gap-3 items-center">
                              <img src={item.image} alt={item.name} className="h-12 w-10 rounded-lg object-cover bg-black border border-white/5" />
                              <div>
                                <p className="text-xs font-semibold text-white uppercase tracking-wider">{item.name}</p>
                                <span className="text-[10px] text-zinc-500">Qty: {item.qty} · Size: M</span>
                              </div>
                            </div>
                            <span className="text-xs text-white font-semibold">{formatPrice(item.price * item.qty, currency)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Bottom Total / Reorder Action */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/5">
                        <div className="text-xs text-zinc-400">
                          <span>Total Amount Paid: </span>
                          <strong className="text-red-400 font-bold">{formatPrice(ord.total, currency)}</strong>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleReorder(ord.items)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[10px] font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
                        >
                          <RefreshCw className="h-3.5 w-3.5" /> Reorder Items
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB: Saved Cards */}
          {activeSubTab === 'Saved Cards' && (
            <div className="space-y-6 animate-fade-in">
              <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
                <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                  Saved Credit / Debit Cards
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {cards.map((c) => (
                    <div key={c.id} className="rounded-2xl border border-white/8 bg-[linear-gradient(135deg,_rgba(255,255,255,0.06),_rgba(255,255,255,0.01))] p-5 space-y-4 shadow-lg text-white">
                      <div className="flex justify-between items-center text-xs tracking-widest text-zinc-400 font-semibold uppercase">
                        <span>{c.brand} Card</span>
                        <span>••••</span>
                      </div>
                      <h4 className="text-lg font-bold font-mono tracking-widest pt-2 text-zinc-300">
                        •••• •••• •••• {c.last4}
                      </h4>
                      <div className="pt-2 flex justify-between items-center text-[10px] text-zinc-500 uppercase tracking-wider">
                        <span>Card Holder</span>
                        <strong className="text-zinc-300 font-semibold">{c.holder}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add Card Form */}
              <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
                <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold">Register Saved Card</h3>
                <form onSubmit={handleAddCard} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Card Number</label>
                      <input
                        type="text"
                        required
                        value={newCardNo}
                        onChange={(e) => setNewCardNo(e.target.value)}
                        placeholder="xxxx xxxx xxxx xxxx"
                        className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">Holder Name</label>
                      <input
                        type="text"
                        required
                        value={newCardHolder}
                        onChange={(e) => setNewCardHolder(e.target.value)}
                        placeholder="e.g. Vardaan Agarwal"
                        className="w-full rounded-xl border border-white/10 bg-black/45 px-3.5 py-3 text-xs sm:text-sm text-white outline-none"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="rounded-full bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-black hover:bg-zinc-200"
                  >
                    Save Card Credentials
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB: Notifications */}
          {activeSubTab === 'Notifications' && (
            <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4 animate-fade-in">
              <h3 className="font-cinzel text-xs uppercase tracking-[0.2em] text-white font-bold pb-2 border-b border-white/5">
                Notification Subscriptions
              </h3>
              <div className="space-y-3">
                {[
                  { title: 'New Drop Alerts', desc: 'Receive priority access links to new collection drops 1 hour before general release.' },
                  { title: 'Restock Warnings', desc: 'Get automated emails if items inside your wishlist or cart are back in stock.' },
                  { title: 'Delivery Timeline updates', desc: 'SMS logs charting pack, dispatch, transit, and delivery updates.' },
                ].map((not) => (
                  <label key={not.title} className="flex gap-4 rounded-xl border border-white/5 bg-black/20 p-4 cursor-pointer hover:border-white/12 transition">
                    <input type="checkbox" defaultChecked className="rounded border-white/10 bg-black/45 text-red-600 focus:ring-0 mt-0.5" />
                    <div>
                      <strong className="text-white text-xs block uppercase tracking-wider">{not.title}</strong>
                      <span className="text-[11px] text-zinc-400 leading-normal block mt-1">{not.desc}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
