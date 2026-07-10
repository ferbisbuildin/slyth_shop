'use client';

import { useEffect, useMemo } from 'react';
import Link from 'next/link';
import { X, ShoppingBag, Trash2, CreditCard } from 'lucide-react';

import Price from './ui/Price';
import { useCart, useUI } from './providers';

/** GST, 5%. Applied to a paise subtotal, so the result is integer paise. */
const GST_RATE = 0.05;

const UPSELLS = [
  { id: 'rebels-utility-cap', name: 'Rebels Utility Cap', pricePaise: 89900, image: '/images/rebels_club.png' },
  { id: 'training-tote-bag', name: 'Training Tote Bag', pricePaise: 129900, image: '/images/slyth_original.png' },
];

export default function SlideCartDrawer() {
  const { cartDrawerOpen, closeCartDrawer } = useUI();
  const { items, subtotalPaise, updateQty, removeItem, addItem } = useCart();

  // Math.round keeps the result an integer number of paise. Never Math.floor:
  // rounding down on every order silently under-collects tax.
  const taxesPaise = useMemo(() => Math.round(subtotalPaise * GST_RATE), [subtotalPaise]);
  const totalPaise = subtotalPaise + taxesPaise;

  // Escape closes the drawer. It previously had no keyboard dismissal at all.
  useEffect(() => {
    if (!cartDrawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') closeCartDrawer();
    };
    document.addEventListener('keydown', onKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [cartDrawerOpen, closeCartDrawer]);

  if (!cartDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-60 flex justify-end bg-black/80 backdrop-blur-sm">
      <button
        type="button"
        onClick={closeCartDrawer}
        className="absolute inset-0 cursor-default"
        aria-label="Close cart"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative z-10 flex h-full w-full max-w-md flex-col justify-between border-l border-white/8 bg-[#09090c] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.65)]"
      >
        <div className="flex items-center justify-between border-b border-white/8 pb-4">
          <div>
            <span className="font-cinzel text-micro font-bold uppercase tracking-[0.3em] text-red-400">
              Slyth Bag
            </span>
            <h2 className="mt-1 text-xl font-bold uppercase text-white">Your Cart ({items.length})</h2>
          </div>
          <button
            type="button"
            onClick={closeCartDrawer}
            aria-label="Close cart"
            className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40 motion-reduce:transition-none"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto py-5 pr-1">
          {items.length === 0 ? (
            <div className="space-y-3 py-16 text-center text-xs uppercase tracking-widest text-zinc-400">
              <ShoppingBag className="mx-auto h-8 w-8 animate-pulse text-zinc-400 motion-reduce:animate-none" aria-hidden="true" />
              <p>Bag is empty</p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div
                  key={item.lineId}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-white/5 bg-black/45 p-3"
                >
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image}
                      alt=""
                      className="h-16 w-12 rounded-lg border border-white/5 bg-black object-cover"
                    />
                    <div>
                      <h3 className="max-w-30 truncate text-xs font-bold uppercase tracking-wide text-white">
                        {item.name}
                      </h3>
                      <span className="block text-micro uppercase text-zinc-400">
                        Size: {item.selectedSize} · Color: {item.selectedColor}
                      </span>
                      <Price paise={item.pricePaise} className="mt-1 block text-xs font-bold text-red-400" />
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-20 items-center justify-between rounded-full border border-white/10 bg-black/45 px-2">
                      <button
                        type="button"
                        onClick={() => updateQty(item.lineId, item.qty - 1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="focus-ring rounded-full px-1 text-xs text-zinc-400 hover:text-white"
                      >
                        −
                      </button>
                      <span className="text-label font-bold text-white">{item.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.lineId, item.qty + 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="focus-ring rounded-full px-1 text-xs text-zinc-400 hover:text-white"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.lineId)}
                      aria-label={`Remove ${item.name} from cart`}
                      className="focus-ring rounded-full p-1 text-zinc-400 transition hover:text-red-400 motion-reduce:transition-none"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {items.length > 0 && (
            <div className="space-y-3 border-t border-white/5 pt-4">
              <span className="block text-micro font-bold uppercase tracking-widest text-zinc-400">
                Add Accessories
              </span>
              <div className="grid gap-2">
                {UPSELLS.map((up) => (
                  <div
                    key={up.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-black/45 p-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={up.image} alt="" className="h-10 w-8 rounded bg-black object-cover" />
                      <div>
                        <p className="max-w-30 truncate font-semibold text-white">{up.name}</p>
                        <Price paise={up.pricePaise} className="text-label text-red-400" />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        addItem({ ...up, selectedSize: 'One size', selectedColor: 'Black', qty: 1 })
                      }
                      className="focus-ring rounded-full bg-white px-3 py-1 text-micro font-bold uppercase text-black hover:bg-zinc-200"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4 rounded-modal border border-white/8 bg-white/3 p-4">
          <div className="space-y-2 text-xs text-zinc-400">
            <div className="flex justify-between">
              <span>Bag Subtotal</span>
              <Price paise={subtotalPaise} className="text-white" />
            </div>
            <div className="flex justify-between">
              <span>Taxes (GST)</span>
              <Price paise={taxesPaise} className="text-white" />
            </div>
            <div className="flex justify-between border-t border-white/5 pt-2 font-bold text-white">
              <span>Estimated Total</span>
              <Price paise={totalPaise} className="text-sm font-bold text-red-400" />
            </div>
          </div>

          <div className="space-y-2">
            <Link
              href="/checkout"
              onClick={closeCartDrawer}
              aria-disabled={items.length === 0}
              className={`focus-ring flex w-full items-center justify-center gap-1.5 rounded-full bg-red-600 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-red-500 motion-reduce:transition-none ${
                items.length === 0 ? 'pointer-events-none opacity-40' : ''
              }`}
            >
              <CreditCard className="h-4 w-4" aria-hidden="true" /> Place Order
            </Link>
            <Link
              href="/cart"
              onClick={closeCartDrawer}
              className="focus-ring block w-full rounded-full border border-white/10 bg-white/5 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-white"
            >
              Open Bag Detail
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
