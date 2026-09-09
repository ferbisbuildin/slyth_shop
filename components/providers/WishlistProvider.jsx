'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const WishlistContext = createContext(null);
const STORAGE_KEY = 'slyth.wishlist.v1';

/**
 * Wishlist state: a set of product ids, persisted to localStorage.
 *
 * Stored as an array because JSON has no Set. Held as a Set in memory so
 * `has()` is O(1) -- ProductCard calls it once per card, and a shop page can
 * render dozens.
 */
export function WishlistProvider({ children }) {
  const [ids, setIds] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  // Sanitize: keep only non-empty strings, dedup, cap at 200
  function sanitizeWishlist(raw) {
    if (!Array.isArray(raw)) return [];
    const seen = new Set();
    const out = [];
    for (const id of raw) {
      if (typeof id !== 'string' || !id.trim()) continue;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(id);
      if (out.length >= 200) break;
    }
    return out;
  }

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setIds(sanitizeWishlist(JSON.parse(raw)));
    } catch {
      // Corrupt or unavailable storage. An empty wishlist is a safe fallback.
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Over quota or disabled; the wishlist still works for this session.
    }
  }, [ids, hydrated]);

  const toggle = useCallback((productId) => {
    setIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  }, []);

  const remove = useCallback((productId) => {
    setIds((prev) => prev.filter((id) => id !== productId));
  }, []);

  const idSet = useMemo(() => new Set(ids), [ids]);
  const has = useCallback((productId) => idSet.has(productId), [idSet]);

  const value = useMemo(
    () => ({ ids, count: ids.length, hydrated, has, toggle, remove }),
    [ids, hydrated, has, toggle, remove],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside <WishlistProvider>');
  return ctx;
}
