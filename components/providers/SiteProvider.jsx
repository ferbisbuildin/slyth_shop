'use client';

import { createContext, useContext } from 'react';

import { DEFAULT_CONTENT, DEFAULT_SHIPPING } from '@/lib/site-content';

const SiteContext = createContext({ shipping: DEFAULT_SHIPPING, content: DEFAULT_CONTENT });

/** Admin-editable shipping rates and storefront text, fetched by the shop layout. */
export function SiteProvider({ shipping, content, children }) {
  return (
    <SiteContext.Provider
      value={{ shipping: shipping ?? DEFAULT_SHIPPING, content: content ?? DEFAULT_CONTENT }}
    >
      {children}
    </SiteContext.Provider>
  );
}

export function useSite() {
  return useContext(SiteContext);
}
