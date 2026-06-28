'use client';

import { createContext, useContext } from 'react';
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from '@/lib/config/site';

/**
 * Distributes the effective {@link SiteSettings} (resolved server-side via
 * getSiteSettings) to CLIENT components. The [locale] layout fetches the settings
 * and wraps the tree in this provider; client components read them via
 * useSiteSettings() instead of importing the static siteConfig. Defaults back to
 * DEFAULT_SITE_SETTINGS if used outside a provider (never throws).
 */

const SettingsContext = createContext<SiteSettings>(DEFAULT_SITE_SETTINGS);

export function SettingsProvider({ value, children }: { value: SiteSettings; children: React.ReactNode }) {
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSiteSettings(): SiteSettings {
  return useContext(SettingsContext);
}
