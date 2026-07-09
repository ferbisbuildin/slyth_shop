'use client';
import React, { useState } from 'react';
import { ShoppingBag, Search, User, Menu, X, Heart, Sparkles, ChevronDown } from 'lucide-react';
const logoImg = '/images/logo png.png';
import CountdownTimer from './CountdownTimer';
import { formatPrice } from '@/utils/format';

export default function Navbar({
  activePage,
  onNavigate,
  cartCount,
  wishlistCount,
  currency,
  onCurrencyChange,
  onOpenSearch,
  onOpenCart,
  user,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const [showBanner, setShowBanner] = useState(true);

  const handleNav = (page, params = {}) => {
    onNavigate(page, params);
    setMobileMenuOpen(false);
    setShopDropdownOpen(false);
  };

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-[#050507]/90 backdrop-blur-xl border-b border-white/8 transition-all duration-300">
      
      {/* Announcement Bar with Countdown */}
      {showBanner && (
        <div className="relative border-b border-white/5 bg-[linear-gradient(90deg,_rgba(239,68,68,0.2),_rgba(255,255,255,0.04),_rgba(239,68,68,0.2))] px-10 py-2 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-6 text-[10px] uppercase tracking-[0.25em] text-red-100 font-sans">
          <span className="flex items-center gap-1.5 font-semibold">
            <Sparkles className="h-3 w-3 text-red-400 animate-pulse" />
            Limited Drop 01 Live Now
          </span>
          <CountdownTimer targetDate="2026-07-31T23:59:59" />
          <span className="hidden md:inline">· Free Shipping Over {formatPrice(4000, currency)}</span>
          <button
            type="button"
            onClick={() => setShowBanner(false)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white p-1 rounded-full hover:bg-white/5 transition cursor-pointer"
            aria-label="Close Announcement Banner"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Navbar Contents */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          
          {/* Logo Section */}
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <img
              src={logoImg}
              alt="Slyth Logo"
              className="h-9 md:h-11 w-auto object-contain transition-transform duration-300 group-hover:scale-105 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]"
            />
          </button>

          {/* Desktop Navigation Links */}
          <div className="hidden xl:flex items-center space-x-6 whitespace-nowrap">
            <button
              type="button"
              onClick={() => handleNav('home')}
              className={`font-sans text-xs font-bold uppercase tracking-[0.15em] transition duration-300 py-2 px-1 hover:text-red-500 cursor-pointer whitespace-nowrap ${
                activePage === 'home' ? 'text-red-500' : 'text-zinc-400'
              }`}
            >
              Home
            </button>

            {/* Shop with Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShopDropdownOpen((o) => !o)}
                className={`font-sans text-xs font-bold uppercase tracking-[0.15em] transition duration-300 flex items-center gap-1.5 py-2 px-1 hover:text-red-500 cursor-pointer whitespace-nowrap ${
                  activePage === 'shop' ? 'text-red-500' : 'text-zinc-400'
                }`}
              >
                Shop
                <ChevronDown className={`h-3 w-3 transition ${shopDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {shopDropdownOpen && (
                <div className="absolute top-12 left-0 w-48 rounded-2xl border border-white/8 bg-[#09090c] p-2 shadow-xl z-50 flex flex-col whitespace-normal">
                  {['Tees', 'Hoodies', 'Oversized', 'Accessories'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleNav('shop', { category: cat })}
                      className="w-full text-left rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-white/5"
                    >
                      {cat}
                    </button>
                  ))}
                  <div className="border-t border-white/5 my-1" />
                  <button
                    type="button"
                    onClick={() => handleNav('collections')}
                    className="w-full text-left rounded-xl px-4 py-2 text-xs font-semibold uppercase tracking-wider text-red-400 hover:text-white hover:bg-white/5 whitespace-nowrap"
                  >
                    View Drops
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNav('collections')}
              className={`font-sans text-xs font-bold uppercase tracking-[0.15em] transition duration-300 py-2 px-1 hover:text-red-500 cursor-pointer whitespace-nowrap ${
                activePage === 'collections' ? 'text-red-500' : 'text-zinc-400'
              }`}
            >
              Collections
            </button>

            <button
              type="button"
              onClick={() => handleNav('support')}
              className={`font-sans text-xs font-bold uppercase tracking-[0.15em] transition duration-300 py-2 px-1 hover:text-red-500 cursor-pointer whitespace-nowrap ${
                activePage === 'support' ? 'text-red-500' : 'text-zinc-400'
              }`}
            >
              Support desk
            </button>
          </div>

          {/* Desktop Right Icons Section */}
          <div className="hidden xl:flex items-center space-x-3 text-zinc-400">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white hover:border-red-500/30 transition duration-300 cursor-pointer"
            >
              <Search className="w-4.5 h-4.5" />
            </button>

            <button
              type="button"
              onClick={() => handleNav('wishlist')}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white hover:border-red-500/30 transition duration-300 cursor-pointer"
            >
              <Heart className="w-4.5 h-4.5" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold">
                  {wishlistCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNav(user ? 'account' : 'auth')}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white hover:border-red-500/30 transition duration-300 cursor-pointer"
            >
              <User className="w-4.5 h-4.5" />
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white hover:border-red-500/30 transition duration-300 cursor-pointer"
            >
              <ShoppingBag className="w-4.5 h-4.5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          {/* Mobile Hamburg Header Buttons */}
          <div className="xl:hidden flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSearch}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-red-500/25 bg-red-500/10 text-white"
            >
              <ShoppingBag className="w-4 h-4 text-red-400" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#09090c]/95 border-b border-white/8 px-4 pt-2 pb-6 space-y-3 shadow-xl">
          {[
            ['home', 'Home'],
            ['shop', 'Shop Catalog'],
            ['collections', 'Collections'],
            ['tracking', 'Track Order'],
            ['support', 'Support Helpdesk'],
            ['static', 'Policies & FAQs'],
            ['wishlist', 'Your Wishlist'],
            [user ? 'account' : 'auth', user ? 'Account Settings' : 'Member Login'],
          ].map(([page, label]) => (
            <button
              key={page}
              type="button"
              onClick={() => handleNav(page)}
              className="block w-full text-left rounded-2xl border border-white/5 bg-black/40 px-4 py-3 text-xs uppercase tracking-wider text-zinc-300 hover:text-white"
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Mobile Bottom Navigation Bar - Floating feel */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-white/8 bg-[#050507]/90 backdrop-blur-xl py-2 px-4 xl:hidden flex justify-around items-center">
        {[
          { icon: <Menu className="h-5.5 w-5.5" />, label: 'Home', page: 'home' },
          { icon: <Search className="h-5.5 w-5.5" />, label: 'Browse', page: 'shop' },
          { icon: <Heart className="h-5.5 w-5.5" />, label: 'Saved', page: 'wishlist' },
          { icon: <User className="h-5.5 w-5.5" />, label: 'Account', page: user ? 'account' : 'auth' },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={() => handleNav(btn.page)}
            className={`flex flex-col items-center gap-1.5 transition ${
              activePage === btn.page ? 'text-red-500' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            {btn.icon}
            <span className="text-[9px] uppercase tracking-widest">{btn.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
