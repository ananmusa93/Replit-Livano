import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Locale } from './i18n/routing';

/** Tailwind-aware className combiner. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Bilingual text stored in the DB / seed as { he, en }. */
export type LocalizedText = { he: string; en: string };

/** Pick the active-locale string, falling back to Hebrew (primary) then English. */
export function pick(value: LocalizedText | string | null | undefined, locale: Locale): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  return value[locale] || value.he || value.en || '';
}

/** Format a price in Israeli Shekel (₪). */
export function formatPrice(amount: number, locale: Locale = 'he'): string {
  return new Intl.NumberFormat(locale === 'he' ? 'he-IL' : 'en-IL', {
    style: 'currency',
    currency: 'ILS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Discounted price helper. */
export function salePrice(base: number, discountPct?: number | null): number {
  if (!discountPct) return base;
  return Math.round(base * (1 - discountPct / 100));
}
