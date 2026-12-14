import 'server-only';

import { createServiceClient } from './supabase/server';
import { audit } from './admin';
import { DEFAULT_SHIPPING, DEFAULT_CONTENT } from './site-content';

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
export async function getShippingRates() {
  const v = await getSetting('shipping');
  const ok = (n) => Number.isInteger(n) && n >= 0;
  return {
    thresholdPaise: ok(v?.thresholdPaise) ? v.thresholdPaise : DEFAULT_SHIPPING.thresholdPaise,
    feePaise: ok(v?.feePaise) ? v.feePaise : DEFAULT_SHIPPING.feePaise,
  };
}

/** Storefront text in effect: admin overrides on top of the defaults. */
export async function getSiteContent() {
  const v = (await getSetting('content')) ?? {};
  const out = { ...DEFAULT_CONTENT };
  for (const k of Object.keys(DEFAULT_CONTENT)) {
    if (typeof v[k] === 'string' && v[k].trim()) out[k] = v[k];
  }
  return out;
}
