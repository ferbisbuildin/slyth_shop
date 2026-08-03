'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const CartContext = createContext(null);
const STORAGE_KEY = 'slyth.cart.v1';

/** Mirrors the caps in app/api/orders/route.js. Enforced here so a cart can
 *  never be built that the order endpoint will reject at submit. */
export const MAX_QTY_PER_LINE = 20;
export const MAX_LINES = 50;

/**
 * Accept a stored line only if it carries the fields the cart arithmetic and
 * the render both require.
 *
 * `JSON.parse` succeeding says nothing about shape. A line missing `pricePaise`
 * makes `pricePaise * qty` NaN, which flows into formatPaise -> assertPaise and
 * throws "amount must be a finite number", blanking the cart page and the
 * drawer for a returning customer -- who then cannot even empty it, because the
 * clear button is on the page that crashed. Anything malformed is dropped.
 */
function isUsableLine(l) {
  return (
    l &&
    typeof l === 'object' &&
    typeof l.lineId === 'string' &&
    typeof l.id !== 'undefined' &&
    Number.isFinite(l.pricePaise) &&
    Number.isInteger(l.qty) &&
    l.qty > 0
  );
}

/** Salvage what is valid from stored state rather than discarding the cart. */
function sanitizeStored(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const out = [];
  for (const line of raw) {
    if (!isUsableLine(line)) continue;
    if (seen.has(line.lineId)) continue; // a duplicate lineId would double-render
    seen.add(line.lineId);
    out.push({ ...line, qty: Math.min(line.qty, MAX_QTY_PER_LINE) });
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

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

  // Order options and the applied coupon live here, not in a page component.
  // They used to be `useState` inside CartClient and CheckoutClient
  // independently: /cart and /checkout are separate routes, so applying a
  // coupon on the cart page and then navigating dropped it silently, and the
  // customer was charged full price against the discounted total they had just
  // been shown. Gift wrap and the order note were lost the same way.
  const [appliedDiscount, setAppliedDiscount] = useState({ code: '', type: '', value: 0 });
  const [giftWrap, setGiftWrap] = useState(false);
  const [orderNote, setOrderNote] = useState('');

  // Hydration: localStorage does not exist during the server render, and
  // reading it during the first client render would produce markup that does
  // not match what the server sent. Load after mount instead, and accept one
  // frame with an empty cart.
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(sanitizeStored(JSON.parse(raw)));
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

    // A line with no variantId is silently dropped at checkout (CheckoutClient
    // filters them out), so the item vanishes from the order the customer
    // thought they placed. Several add-to-cart call sites -- Quick Add, upsells,
    // reorder -- do not pass one. Resolve it here, from the product's variants,
    // as a last line of defence: match the chosen size, else the first in-stock
    // variant, else the first. If the product carries no variants at all we
    // still store the line, but it will be rejected server-side rather than
    // charged wrong.
    let variantId = item.variantId ?? null;
    if (!variantId && Array.isArray(item.variants) && item.variants.length) {
      const bySize = item.variants.find((v) => v.size === size);
      const inStock = item.variants.find((v) => v.stockQty > 0);
      variantId = (bySize ?? inStock ?? item.variants[0])?.id ?? null;
    }

    const lineId = `${item.id}-${size}-${color}`;

    setItems((prev) => {
      const existing = prev.find((l) => l.lineId === lineId);
      if (existing) {
        // Clamp rather than reject: adding a 6th of something you already have
        // 18 of should give you 20, not an error.
        return prev.map((l) =>
          l.lineId === lineId ? { ...l, qty: Math.min(l.qty + qty, MAX_QTY_PER_LINE) } : l,
        );
      }
      if (prev.length >= MAX_LINES) return prev; // the order endpoint rejects >50
      return [
        ...prev,
        {
          ...item,
          variantId,
          lineId,
          selectedSize: size,
          selectedColor: color,
          qty: Math.min(qty, MAX_QTY_PER_LINE),
        },
      ];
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
      const capped = Math.min(qty, MAX_QTY_PER_LINE);
      setItems((prev) => prev.map((l) => (l.lineId === lineId ? { ...l, qty: capped } : l)));
    },
    [removeItem],
  );

  const clear = useCallback(() => {
    setItems([]);
    // A coupon is scoped to the cart that earned it. Leaving it applied across
    // a clear would carry a min-order discount onto an empty or unrelated cart.
    setAppliedDiscount({ code: '', type: '', value: 0 });
    setGiftWrap(false);
    setOrderNote('');
  }, []);

  const count = useMemo(() => items.reduce((n, l) => n + l.qty, 0), [items]);

  const subtotalPaise = useMemo(
    () => items.reduce((sum, l) => sum + l.pricePaise * l.qty, 0),
    [items],
  );

  /**
   * Re-check the applied coupon whenever the cart's subtotal changes.
   *
   * A coupon is validated against the subtotal at the moment it is applied. If
   * the customer then removes items and drops below `min_order_paise`, the UI
   * kept showing the discount while priceCart server-side found the coupon
   * unusable and *silently ignored it* -- so the order was charged more than
   * the total on screen, with no error anywhere. Re-validating here means the
   * discount disappears from the UI at the same moment it stops applying to the
   * order, and `couponDropped` lets the cart say why.
   */
  const [couponDropped, setCouponDropped] = useState('');

  // The subtotal the applied coupon was last validated against. Re-checking is
  // keyed on this rather than on the discount object, so the effect settles
  // after one round-trip: writing a corrected discount would otherwise change
  // the very values the dependency array watches.
  const validatedAtRef = useRef(null);

  useEffect(() => {
    if (!appliedDiscount.code) {
      validatedAtRef.current = null;
      return;
    }
    // Already checked at this exact subtotal. Without this the effect re-fires
    // on every mount of a page that uses the cart, and again after it rewrites
    // the discount, turning a coupon into a stream of requests.
    if (validatedAtRef.current === subtotalPaise) return;

    let cancelled = false;

    (async () => {
      try {
        const res = await fetch('/api/coupons/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: appliedDiscount.code, subtotalPaise }),
        });
        const data = await res.json();
        if (cancelled) return;

        // Record what this answer applies to before writing state, so the
        // rewrite below cannot trigger another round.
        validatedAtRef.current = subtotalPaise;

        if (!data.valid) {
          setCouponDropped(data.error ?? 'Your coupon no longer applies to this cart.');
          setAppliedDiscount({ code: '', type: '', value: 0 });
          return;
        }
        setAppliedDiscount((prev) =>
          prev.value === data.value && prev.type === data.type
            ? prev // same object: no re-render, no further effect run
            : { code: data.code, type: data.type, value: data.value },
        );
      } catch {
        // Network failure: leave the coupon applied and allow a later retry.
        // priceCart re-validates server-side regardless, so the charged total
        // stays correct either way.
      }
    })();

    return () => {
      cancelled = true;
    };
    // Keyed on the subtotal and the code only. Including the discount's type
    // and value would re-run this every time it writes a corrected discount.
  }, [subtotalPaise, appliedDiscount.code]);

  const applyDiscount = useCallback((discount) => {
    setCouponDropped('');
    // Applied against the current subtotal, so the effect need not re-check it.
    validatedAtRef.current = subtotalPaise;
    setAppliedDiscount(discount);
  }, [subtotalPaise]);

  const value = useMemo(
    () => ({
      items,
      count,
      subtotalPaise,
      hydrated,
      addItem,
      removeItem,
      updateQty,
      clear,
      appliedDiscount,
      applyDiscount,
      couponDropped,
      giftWrap,
      setGiftWrap,
      orderNote,
      setOrderNote,
    }),
    [
      items,
      count,
      subtotalPaise,
      hydrated,
      addItem,
      removeItem,
      updateQty,
      clear,
      appliedDiscount,
      applyDiscount,
      couponDropped,
      giftWrap,
      orderNote,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
