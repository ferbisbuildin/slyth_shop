'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'slyth.cart.v1';

/**
 * Cart state, lifted out of App.jsx so it survives navigation between real
 * routes. Previously this lived in a useState inside the SPA shell; splitting
 * the shell into routes without lifting it first would have emptied the cart
 * on every page change.
 *
 * A cart line is identified by (productId, size, color), not by product alone
 * -- the same hoodie in L and in XL are two lines. That composite is `lineId`.
 *
 * Prices are integer paise. See lib/money.js.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  // Hydration: localStorage does not exist during the server render, and
  // reading it during the first client render would produce markup that does
  // not match what the server sent. Load after mount instead, and accept one
  // frame with an empty cart.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // Corrupt or unavailable storage (private mode, quota, hand-edited JSON).
      // An empty cart is a safe fallback; a thrown error here would blank the
      // whole page.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return; // don't clobber stored state with the initial []
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Over quota, or storage disabled. The cart still works for this session.
    }
  }, [items, hydrated]);

  const addItem = useCallback((item) => {
    const size = item.selectedSize ?? 'M';
    const color = item.selectedColor ?? 'Black';
    const qty = item.qty ?? 1;
    const lineId = `${item.id}-${size}-${color}`;

    setItems((prev) => {
      const existing = prev.find((l) => l.lineId === lineId);
      if (existing) {
        return prev.map((l) => (l.lineId === lineId ? { ...l, qty: l.qty + qty } : l));
      }
      return [...prev, { ...item, lineId, selectedSize: size, selectedColor: color, qty }];
    });
  }, []);

  const removeItem = useCallback((lineId) => {
    setItems((prev) => prev.filter((l) => l.lineId !== lineId));
  }, []);

  const updateQty = useCallback(
    (lineId, qty) => {
      if (qty <= 0) {
        removeItem(lineId);
        return;
      }
      setItems((prev) => prev.map((l) => (l.lineId === lineId ? { ...l, qty } : l)));
    },
    [removeItem],
  );

  const clear = useCallback(() => setItems([]), []);

  const count = useMemo(() => items.reduce((n, l) => n + l.qty, 0), [items]);

  const subtotalPaise = useMemo(
    () => items.reduce((sum, l) => sum + l.pricePaise * l.qty, 0),
    [items],
  );

  const value = useMemo(
    () => ({ items, count, subtotalPaise, hydrated, addItem, removeItem, updateQty, clear }),
    [items, count, subtotalPaise, hydrated, addItem, removeItem, updateQty, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
