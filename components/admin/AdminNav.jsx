'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

/**
 * Admin navigation, for both the desktop sidebar and the phone.
 *
 * The sidebar was `hidden lg:block` with nothing in its place below that
 * breakpoint, so on a phone the admin panel had no navigation at all -- every
 * page was reachable only by typing its URL. A shop owner checking an order
 * from their phone is the normal case, not an edge one.
 *
 * The active link is derived from the pathname rather than passed in, so a page
 * cannot forget to declare itself.
 */
export default function AdminNav({ items, email, signOutSlot }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close on navigation. Without this the sheet stays open over the page the
  // admin just asked for.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // A drawer that leaves the page scrolling underneath it feels broken.
  useEffect(() => {
    if (!open) return undefined;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const isActive = (href) =>
    href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);

  const links = (
    <nav className="space-y-1">
      {items.map(({ href, label, Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={[
              'focus-ring flex items-center gap-3 rounded-xl px-3 py-2.5',
              'text-xs font-semibold uppercase tracking-wider transition',
              'motion-reduce:transition-none',
              active
                ? 'bg-red-500/10 text-red-400'
                : 'text-zinc-400 hover:bg-white/5 hover:text-white',
            ].join(' ')}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-2 border-t border-white/5 pt-4">
      <p className="truncate text-micro uppercase tracking-widest text-zinc-500">{email}</p>
      {signOutSlot}
      <Link
        href="/"
        className="focus-ring block rounded-xl px-3 py-2 text-xs uppercase tracking-wider text-zinc-500 hover:text-white"
      >
        ← Storefront
      </Link>
    </div>
  );

  return (
    <>
      {/* Phone: a bar with the trigger, and a drawer. */}
      <div className="lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
              Slyth
            </span>
            <p className="font-gothic text-xl uppercase tracking-wide text-white">Admin</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open admin menu"
            aria-expanded={open}
            className="focus-ring rounded-xl border border-white/10 bg-white/5 p-2.5 text-zinc-300 hover:text-white"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden">
            {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
            <div
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Admin menu"
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-6 overflow-y-auto border-r border-white/8 bg-canvas p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
                    Slyth
                  </span>
                  <p className="font-gothic text-2xl uppercase tracking-wide text-white">Admin</p>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close admin menu"
                  className="focus-ring rounded-full border border-white/10 bg-white/5 p-2 text-zinc-400 hover:text-white"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {links}
              <div className="mt-auto">{footer}</div>
            </div>
          </div>
        )}
      </div>

      {/* Desktop sidebar. */}
      <div className="hidden lg:block">
        <div className="sticky top-8 space-y-6">
          <div>
            <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
              Slyth
            </span>
            <p className="mt-1 font-gothic text-2xl uppercase tracking-wide text-white">Admin</p>
          </div>
          {links}
          {footer}
        </div>
      </div>
    </>
  );
}
