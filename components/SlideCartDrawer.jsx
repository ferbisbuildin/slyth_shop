'use client';
import React from 'react';
import { X, ShoppingBag, Trash2, Plus, Minus, CreditCard } from 'lucide-react';
import { formatPrice } from '@/utils/format';
const slythOriginal = '/images/slyth_original.png';
const rebelsClub = '/images/rebels_club.png';

const drawerUpsells = [
  { id: 4, name: 'Rebels Utility Cap', price: 899, image: rebelsClub },
  { id: 6, name: 'Training Tote Bag', price: 1299, image: slythOriginal },
];

export default function SlideCartDrawer({
  isOpen,
  onClose,
  cartItems,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
  onAddToCart,
  currency,
}) {
  const cartSubtotal = React.useMemo(() => {
    return cartItems.reduce((total, item) => total + item.price * item.qty, 0);
  }, [cartItems]);

  const taxes = Math.round(cartSubtotal * 0.05);
  const cartTotal = cartSubtotal + taxes;

  const handleCheckout = () => {
    onClose();
    onNavigate('checkout');
  };

  const handleViewCart = () => {
    onClose();
    onNavigate('cart');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex justify-end">
      {/* Tap out zone */}
      <button type="button" onClick={onClose} className="absolute inset-0 cursor-default" aria-label="close drawer" />

      {/* Drawer */}
      <div className="relative w-full max-w-md border-l border-white/8 bg-[#09090c] p-6 shadow-[0_20px_80px_rgba(0,0,0,0.65)] flex flex-col justify-between h-full z-10 animate-slide-left">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 pb-4">
          <div>
            <span className="font-cinzel text-micro tracking-[0.3em] text-red-400 uppercase font-bold">SLYTH BAG</span>
            <h3 className="text-xl font-bold text-white uppercase mt-1">Your Cart ({cartItems.length})</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition hover:border-red-500/40"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable Items List */}
        <div className="flex-1 overflow-y-auto py-5 space-y-4 pr-1">
          {cartItems.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 uppercase tracking-widest text-xs space-y-3">
              <ShoppingBag className="h-8 w-8 text-zinc-400 mx-auto animate-pulse" />
              <p>Bag is empty</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item, idx) => (
                <div key={item.cartId || idx} className="rounded-2xl border border-white/5 bg-black/45 p-3 flex gap-3 items-center justify-between">
                  <div className="flex gap-3 items-center">
                    <img src={item.image} alt={item.name} className="h-16 w-12 object-cover rounded-lg bg-black border border-white/5" />
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wide truncate max-w-[120px]">{item.name}</h4>
                      <span className="text-micro text-zinc-500 block uppercase">
                        Size: {item.selectedSize || 'M'} · Color: {item.selectedColor || 'Black'}
                      </span>
                      <strong className="text-xs text-red-400 mt-1 block">{formatPrice(item.price, currency)}</strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Qty increment */}
                    <div className="flex items-center justify-between rounded-full border border-white/10 bg-black/45 h-8 px-2 w-20">
                      <button type="button" onClick={() => onUpdateQty(item.cartId || item.id, item.qty - 1)} className="text-zinc-500 hover:text-white text-xs">
                        -
                      </button>
                      <span className="text-label font-bold text-white">{item.qty}</span>
                      <button type="button" onClick={() => onUpdateQty(item.cartId || item.id, item.qty + 1)} className="text-zinc-500 hover:text-white text-xs">
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.cartId || item.id)}
                      className="text-zinc-500 hover:text-red-400 transition"
                      title="Remove product"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Upsells Drawer */}
          {cartItems.length > 0 && (
            <div className="pt-4 border-t border-white/5 space-y-3">
              <span className="block text-micro uppercase tracking-widest text-zinc-500 font-bold">
                Add Accessories
              </span>
              <div className="grid gap-2">
                {drawerUpsells.map((up) => (
                  <div key={up.id} className="rounded-xl border border-white/5 bg-black/10 p-2 flex items-center justify-between gap-3 text-xs">
                    <div className="flex gap-2 items-center">
                      <img src={up.image} alt={up.name} className="h-10 w-8 object-cover rounded bg-black" />
                      <div>
                        <p className="font-semibold text-white truncate max-w-[120px]">{up.name}</p>
                        <p className="text-label text-red-400">{formatPrice(up.price, currency)}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddToCart({ ...up, selectedSize: 'One size', selectedColor: 'Black', qty: 1 })}
                      className="rounded-full bg-white px-3 py-1 text-micro font-bold text-black uppercase hover:bg-zinc-200"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer Summary & Redirects */}
        <div className="rounded-modal border border-white/8 bg-white/3 p-4 space-y-4">
          <div className="space-y-2 text-xs text-zinc-400">
            <div className="flex justify-between"><span>Bag Subtotal</span><span className="text-white">{formatPrice(cartSubtotal, currency)}</span></div>
            <div className="flex justify-between"><span>Taxes (GST)</span><span className="text-white">{formatPrice(taxes, currency)}</span></div>
            <div className="flex justify-between font-bold text-white border-t border-white/5 pt-2">
              <span>Estimated Total</span>
              <span className="text-red-400 font-bold text-sm">{formatPrice(cartTotal, currency)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={handleCheckout}
              className="w-full rounded-full bg-red-600 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-red-500 disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center gap-1.5"
            >
              <CreditCard className="h-4 w-4" /> Place Order
            </button>
            <button
              type="button"
              onClick={handleViewCart}
              className="w-full rounded-full border border-white/10 bg-white/5 py-2.5 text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:border-white/10 hover:text-white"
            >
              Open Bag Detail
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
