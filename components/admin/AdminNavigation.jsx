'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Ticket,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ShieldCheck,
  ChevronRight,
  Settings,
  Inbox,
} from 'lucide-react';
import { adminSignOut } from '@/app/admin/login/actions';

const NAV = [
  { href: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
  { href: '/admin/orders', label: 'Orders', Icon: ShoppingBag },
  { href: '/admin/products', label: 'Products', Icon: Package },
  { href: '/admin/coupons', label: 'Coupons', Icon: Ticket },
  { href: '/admin/messages', label: 'Messages', Icon: Inbox },
  { href: '/admin/settings', label: 'Settings', Icon: Settings },
];

export default function AdminNavigation({ adminEmail }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (href) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  return (
    <>
      {/* Mobile Top Header */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/8 bg-[#070709]/95 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/admin" className="flex items-center gap-2">
          <span className="font-cinzel text-micro font-bold uppercase tracking-[0.25em] text-red-500">
            Slyth
          </span>
          <span className="font-gothic text-base uppercase tracking-wider text-white">Admin</span>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-zinc-300 hover:text-white"
          >
            <span>Store</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-zinc-300 hover:text-white"
            aria-label="Toggle admin navigation menu"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-x-0 top-14 z-30 border-b border-white/10 bg-[#070709] p-4 shadow-2xl lg:hidden animate-in slide-in-from-top-2 duration-200">
          <nav className="space-y-1">
            {NAV.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                    active
                      ? 'bg-red-500/15 border border-red-500/30 text-white font-bold'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? 'text-red-500' : 'text-zinc-400'}`} />
                    <span>{label}</span>
                  </div>
                  {active && <ChevronRight className="h-3.5 w-3.5 text-red-500" />}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-white/5 pt-3 space-y-2">
            <div className="flex items-center gap-2 px-3 py-1 text-micro uppercase tracking-widest text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-red-400 shrink-0" />
              <span className="truncate">{adminEmail}</span>
            </div>
            <form action={adminSignOut}>
              <button
                type="submit"
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-white/8 lg:bg-[#070709] lg:px-4 lg:py-6 lg:justify-between shadow-2xl">
        <div className="space-y-6">
          {/* Brand header */}
          <div className="px-2">
            <div className="flex items-center gap-2">
              <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-500">
                Slyth
              </span>
              <span className="rounded-full bg-red-500/10 border border-red-500/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-red-400">
                Admin
              </span>
            </div>
            <p className="mt-1 font-gothic text-2xl uppercase tracking-wide text-white">Management</p>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {NAV.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`focus-ring flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold uppercase tracking-wider transition-all duration-200 ${
                    active
                      ? 'bg-red-600/15 border border-red-500/40 text-white shadow-[0_0_15px_rgba(239,68,68,0.15)] font-bold'
                      : 'text-zinc-400 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`h-4 w-4 ${active ? 'text-red-500' : 'text-zinc-400'}`} />
                    <span>{label}</span>
                  </div>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Footer profile & actions */}
        <div className="space-y-2 border-t border-white/5 pt-4">
          <div className="flex items-center gap-2 px-2 py-1 text-micro font-medium uppercase tracking-widest text-zinc-500">
            <ShieldCheck className="h-3.5 w-3.5 text-red-400 shrink-0" />
            <p className="truncate" title={adminEmail}>
              {adminEmail}
            </p>
          </div>

          <Link
            href="/"
            target="_blank"
            className="focus-ring flex items-center justify-between rounded-xl px-3 py-2 text-xs uppercase tracking-wider text-zinc-400 hover:bg-white/5 hover:text-white transition"
          >
            <span>Live Storefront</span>
            <ExternalLink className="h-3.5 w-3.5 text-zinc-500" />
          </Link>

          <form action={adminSignOut}>
            <button
              type="submit"
              className="focus-ring flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:bg-red-500/10 hover:text-red-400 transition"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Mobile Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#050507]/95 px-2 py-2 backdrop-blur-xl lg:hidden">
        {NAV.map(({ href, label, Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider transition ${
                active ? 'text-red-500 font-bold' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <Icon className={`h-5 w-5 ${active ? 'text-red-500' : 'text-zinc-400'}`} />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
