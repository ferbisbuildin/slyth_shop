import 'server-only';

import { createServiceClient } from './supabase/server';
import { audit } from './admin';
import { unstable_cache } from 'next/cache';
import { DEFAULT_SHIPPING } from './site-content';

/** Read one site_settings value, or null if unset or unreachable. */
export async function getSetting(key) {
  try {
    const { data, error } = await createServiceClient()
      .from('site_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (error) throw error;
    return data?.value ?? null;
  } catch (err) {
    console.warn(`[settings] read ${key} failed:`, err?.message ?? err);
    return null;
  }
}

/** Upsert one site_settings value and record who changed it. Throws on failure. */
export async function setSetting(admin, key, value) {
  const { error } = await createServiceClient()
    .from('site_settings')
    .upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(`Failed to save ${key}: ${error.message}`);
  await audit(admin, `settings.${key}`, { targetType: 'site_settings', targetId: key, detail: value });
}

/** Shipping rates in effect: admin overrides on top of the code defaults. */
async function fetchShippingRates() {
  const v = await getSetting('shipping');
  const ok = (n) => Number.isInteger(n) && n >= 0;
  return {
    thresholdPaise: ok(v?.thresholdPaise) ? v.thresholdPaise : DEFAULT_SHIPPING.thresholdPaise,
    feePaise: ok(v?.feePaise) ? v.feePaise : DEFAULT_SHIPPING.feePaise,
  };
}

// Read on every storefront page and every checkout; invalidated by saveShipping.
export const getShippingRates = unstable_cache(fetchShippingRates, ['shipping_rates'], {
  tags: ['shipping'],
  revalidate: 3600,
});
