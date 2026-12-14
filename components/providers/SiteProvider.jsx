'use client';

import { createContext, useContext } from 'react';

import { DEFAULT_CONTENT, DEFAULT_SHIPPING } from '@/lib/site-content';

const SiteContext = createContext({ shipping: DEFAULT_SHIPPING, content: DEFAULT_CONTENT });

/** Admin-editable shipping rates (from the shop layout) and storefront text. */
export function SiteProvider({ shipping, children }) {
  return (
    <SiteContext.Provider
      value={{ shipping: shipping ?? DEFAULT_SHIPPING, content: DEFAULT_CONTENT }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
