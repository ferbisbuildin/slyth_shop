'use client';
import React, { useState } from 'react';
import { Search, MapPin, Truck, Check, PackageCheck, AlertTriangle } from 'lucide-react';

const mockTrackResults = {
  'SLYTH-48291': {
    id: '48291',
    status: 'in-transit',
    date: 'Expected Tuesday, June 30',
    address: 'Vardaan Agarwal, C-24, Sector 62, Noida, UP - 201301',
    deliveryMethod: 'Standard Shipping',
    steps: [
      { label: 'Order Placed & Verified', date: 'June 25, 10:45 AM', completed: true },
      { label: 'Packed & Sealed in Warehouse', date: 'June 25, 4:20 PM', completed: true },
      { label: 'Departed Fulfillment Gateway', date: 'June 26, 8:15 AM', completed: true },
      { label: 'In Transit Logistics Node', date: 'June 27, 2:10 PM', completed: true },
      { label: 'Out for Courier Delivery', date: 'June 30, 9:00 AM', completed: false },
      { label: 'Delivered Securely', date: 'June 30, 4:00 PM', completed: false },
    ],
  },
  'SLYTH-1024': {
    id: '1024',
    status: 'delivered',
    date: 'Delivered June 18',
    address: 'Vardaan Agarwal, C-24, Noida, UP',
    deliveryMethod: 'Standard Shipping',
    steps: [
      { label: 'Order Placed & Verified', date: 'June 15, 08:30 AM', completed: true },
      { label: 'Packed & Sealed in Warehouse', date: 'June 15, 01:10 PM', completed: true },
      { label: 'Departed Fulfillment Gateway', date: 'June 15, 07:00 PM', completed: true },
      { label: 'In Transit Logistics Node', date: 'June 16, 11:20 AM', completed: true },
      { label: 'Out for Courier Delivery', date: 'June 18, 10:00 AM', completed: true },
      { label: 'Delivered Securely', date: 'June 18, 02:45 PM', completed: true },
    ],
  },
};

export default function TrackingView({ initialTrackingNum = '' }) {
  const [query, setQuery] = useState(initialTrackingNum || 'SLYTH-48291');
  const [activeTracking, setActiveTracking] = useState(mockTrackResults[initialTrackingNum || 'SLYTH-48291']);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    setErrorMsg('');
    setActiveTracking(null);
    const key = query.trim().toUpperCase();

    if (mockTrackResults[key]) {
      setActiveTracking(mockTrackResults[key]);
    } else {
      setErrorMsg('No tracking record matching that token was found. Try SLYTH-48291.');
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-[10px] tracking-[0.35em] text-red-400 uppercase font-bold block mb-1">
          Logistics
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Track Order</h2>
        <p className="mt-2 text-sm text-zinc-500 max-w-xl">
          Enter your shipment tracking token to inspect live package courier milestones.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Left: Milestone timeline details */}
        <div className="space-y-6">
          {/* Tracking Search Input */}
          <form onSubmit={handleSearch} className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-4">
            <label className="block text-[10px] uppercase tracking-wider text-zinc-500 mb-1 font-semibold">
              Enter Tracking Number
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. SLYTH-48291"
                required
                className="flex-1 rounded-full border border-white/10 bg-black/45 px-5 py-3.5 text-xs sm:text-sm text-white outline-none focus:border-red-500/40"
              />
              <button
                type="submit"
                className="rounded-full bg-red-600 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-white hover:bg-red-500 flex items-center gap-1.5"
              >
                <Search className="h-4 w-4" /> Locate
              </button>
            </div>
            {errorMsg && <p className="text-xs text-red-400 font-semibold">{errorMsg}</p>}
          </form>

          {activeTracking && (
            <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 sm:p-8 space-y-6 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/5 pb-4">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">Current Status</span>
                  <h4 className="text-xl font-bold text-white uppercase mt-1">
                    {activeTracking.status === 'delivered' ? 'DELIVERED' : 'IN TRANSIT'}
                  </h4>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase tracking-wider text-zinc-500 block">ETA Delivery</span>
                  <span className="text-sm font-semibold text-red-400 mt-1 block">{activeTracking.date}</span>
                </div>
              </div>

              {/* Steps timeline */}
              <div className="relative pl-6 border-l-2 border-zinc-800 space-y-6 py-2 ml-4">
                {activeTracking.steps.map((st, idx) => (
                  <div key={idx} className="relative">
                    {/* Bullet marker */}
                    <span
                      className={`absolute -left-[31px] top-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 ${
                        st.completed
                          ? 'border-red-500 bg-red-500 text-white'
                          : 'border-zinc-800 bg-[#09090c]'
                      }`}
                    >
                      {st.completed && <Check className="h-2.5 w-2.5" />}
                    </span>
                    <div>
                      <h5 className={`text-xs font-bold uppercase tracking-wider ${st.completed ? 'text-white' : 'text-zinc-500'}`}>
                        {st.label}
                      </h5>
                      <span className="block text-[10px] text-zinc-500 mt-0.5">{st.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right side information summary card */}
        {activeTracking && (
          <div className="rounded-[2.5rem] border border-white/8 bg-white/3 p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-white uppercase tracking-wider pb-2 border-b border-white/8">
              Shipment Details
            </h3>
            <div className="space-y-4 text-xs text-zinc-400">
              <div className="space-y-1">
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 block">Consignee Address</span>
                <p className="text-white leading-relaxed">{activeTracking.address}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 block">Carrier Agent</span>
                <p className="text-white">SLYTH Express Logis-Partner</p>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] uppercase tracking-wider text-zinc-500 block">Delivery Method</span>
                <p className="text-white">{activeTracking.deliveryMethod}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
