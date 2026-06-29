import 'server-only';
import { cache } from 'react';
import { getSupabaseServer } from '@/lib/supabase/server';
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '@/lib/config/site';
import type { LocalizedText } from '@/lib/utils';

/**
 * Effective site settings = the admin-saved overrides (site_settings singleton,
 * migration 0015) merged over the in-repo DEFAULT_SITE_SETTINGS. Safe before the
 * migration / with no env (returns the defaults), so the storefront is unchanged
 * until a value is saved. React.cache → one read per request, shared across the
 * layout + every server component that needs it.
 */

function str(v: unknown, fallback: string): string {
  return typeof v === 'string' && v.trim() ? v : fallback;
}
/**
 * Optional string: keeps a PRESENT-but-empty value ('' = a deliberate clear, e.g.
 * hiding a social network) and only falls back when the key is absent / not a
 * string (a partial blob being completed). Distinguishes "cleared" from "missing".
 */
function optStr(v: unknown, fallback: string): string {
  return typeof v === 'string' ? v.trim() : fallback;
}
function num(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}
function localized(v: unknown, fallback: LocalizedText): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return {
      he: typeof o.he === 'string' && o.he.trim() ? o.he : fallback.he,
      en: typeof o.en === 'string' && o.en.trim() ? o.en : fallback.en,
    };
  }
  return fallback;
}

/** Merge a partial/untrusted jsonb blob over the defaults into a full SiteSettings. */
export function mergeSettings(data: unknown): SiteSettings {
  const d = (data && typeof data === 'object' ? data : {}) as Record<string, any>;
  const social = (d.social && typeof d.social === 'object' ? d.social : {}) as Record<string, any>;
  return {
    name: str(d.name, DEFAULT_SITE_SETTINGS.name),
    email: str(d.email, DEFAULT_SITE_SETTINGS.email),
    phone: str(d.phone, DEFAULT_SITE_SETTINGS.phone),
    whatsapp: str(d.whatsapp, DEFAULT_SITE_SETTINGS.whatsapp),
    location: localized(d.location, DEFAULT_SITE_SETTINGS.location),
    // Social URLs are clearable (blank = hide that network), so a present-but-empty
    // value is preserved; an absent key falls back to the default.
    social: {
      instagram: optStr(social.instagram, DEFAULT_SITE_SETTINGS.social.instagram),
      facebook: optStr(social.facebook, DEFAULT_SITE_SETTINGS.social.facebook),
      tiktok: optStr(social.tiktok, DEFAULT_SITE_SETTINGS.social.tiktok),
    },
    freeShippingThreshold: num(d.freeShippingThreshold, DEFAULT_SITE_SETTINGS.freeShippingThreshold),
    shippingFee: num(d.shippingFee, DEFAULT_SITE_SETTINGS.shippingFee),
    seo: mergeSeo(d.seo),
  };
}

function mergeSeo(v: unknown): SiteSettings['seo'] {
  const d = (v && typeof v === 'object' ? v : {}) as Record<string, any>;
  const def = DEFAULT_SITE_SETTINGS.seo;
  return {
    metaTitle: localized(d.metaTitle, def.metaTitle),
    titleSuffix: str(d.titleSuffix, def.titleSuffix),
    metaDescription: localized(d.metaDescription, def.metaDescription),
    // Clearable (present-empty preserved); absent → default.
    ogImage: optStr(d.ogImage, def.ogImage),
    googleSiteVerification: optStr(d.googleSiteVerification, def.googleSiteVerification),
  };
}

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const supabase = getSupabaseServer();
  if (!supabase) return DEFAULT_SITE_SETTINGS;
  try {
    const { data, error } = await supabase.from('site_settings').select('data').eq('id', 'global').maybeSingle();
    if (error || !data) return DEFAULT_SITE_SETTINGS;
    return mergeSettings(data.data);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
});
