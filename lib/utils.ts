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

/* ── Discount model ────────────────────────────────────────────────────────
 * A product's discount is EITHER a percentage off the base price OR a fixed
 * currency (₪) amount off (DB: products.discount_type + discount_value, 0010).
 * These helpers are the SINGLE source of truth for discount math so the storefront,
 * the configurator and the admin all compute the same final price for both types.
 */

export type DiscountType = 'percentage' | 'fixed';

/** The discount fields any priced entity may carry (product, cart/wishlist item). */
export interface DiscountInput {
  discountType?: DiscountType | null;
  discountValue?: number | null;
  /** @deprecated legacy percentage-only column; used ONLY as a fallback (seed /
   *  un-migrated rows) when discountValue is absent. */
  discountPct?: number | null;
}

/**
 * Normalize a product's discount fields to a `{ type, value }` pair, or `null`
 * when there is no active discount. Prefers the unified `discountValue`; falls
 * back to the legacy `discountPct` (always a percentage) so reads are correct
 * whether or not migration 0010 has run.
 */
export function resolveDiscount(p: DiscountInput): { type: DiscountType; value: number } | null {
  let type: DiscountType = p.discountType ?? 'percentage';
  let value: number | null = p.discountValue ?? null;
  if (value == null && p.discountPct != null) {
    type = 'percentage';
    value = p.discountPct;
  }
  if (value == null || !(value > 0)) return null;
  return { type, value };
}

/** Currency amount taken off `base` by a resolved discount, clamped to [0, base]. */
export function discountAmount(base: number, d: { type: DiscountType; value: number } | null): number {
  if (!d || !(base > 0)) return 0;
  const off = d.type === 'percentage' ? base * (d.value / 100) : d.value;
  return Math.max(0, Math.min(base, Math.round(off)));
}

/** Final price after the product's discount (never below 0). Type-aware. */
export function salePrice(p: { basePrice: number } & DiscountInput): number {
  return p.basePrice - discountAmount(p.basePrice, resolveDiscount(p));
}

/** Short sale-badge text for a product's discount: "-25%" or "-₪500". null if none. */
export function discountBadge(p: DiscountInput, locale: Locale = 'he'): string | null {
  const d = resolveDiscount(p);
  if (!d) return null;
  return d.type === 'percentage' ? `-${d.value}%` : `-${formatPrice(d.value, locale)}`;
}
