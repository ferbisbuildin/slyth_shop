'use client';

import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const UIContext = createContext(null);

/**
 * Overlay state that outlives a route change: the search overlay, the slide-out
 * cart drawer, and the global modals.
 *
 * These were booleans in App.jsx. The Navbar renders in the shared layout and
 * needs to open the drawer from any route, so the state has to sit above the
 * route boundary rather than inside a page.
 */
export function UIProvider({ children }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [aiSizeOpen, setAiSizeOpen] = useState(false);
  const [bundleBuilderOpen, setBundleBuilderOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const openCartDrawer = useCallback(() => setCartDrawerOpen(true), []);
  const closeCartDrawer = useCallback(() => setCartDrawerOpen(false), []);

  const value = useMemo(
    () => ({
      searchOpen,
      openSearch,
      closeSearch,
      cartDrawerOpen,
      openCartDrawer,
      closeCartDrawer,
      aiSizeOpen,
      setAiSizeOpen,
      bundleBuilderOpen,
      setBundleBuilderOpen,
      comparisonOpen,
      setComparisonOpen,
    }),
    [
      searchOpen,
      openSearch,
      closeSearch,
      cartDrawerOpen,
      openCartDrawer,
      closeCartDrawer,
      aiSizeOpen,
      setAiSizeOpen,
      bundleBuilderOpen,
      setBundleBuilderOpen,
      comparisonOpen,
      setComparisonOpen,
    ],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used inside <UIProvider>');
  return ctx;
}
