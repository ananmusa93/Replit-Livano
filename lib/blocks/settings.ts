import { pick, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

/**
 * Storefront-side readers for block settings (Slice 7 Phase C). Sections call these to
 * honor the Visual Builder's per-block edits while falling back to their defaults when a
 * setting is absent. Pure + dependency-light so any section can use them.
 */

/** Heading override → localized string, or undefined to keep the section's default copy. */
export function headingOverride(settings: Record<string, unknown> | undefined, locale: Locale): string | undefined {
  const h = settings?.heading as LocalizedText | undefined;
  if (h && typeof h === 'object' && (h.he?.trim() || h.en?.trim())) return pick(h, locale);
  return undefined;
}

/** Positive integer limit, or the fallback (undefined = "no limit / show all"). */
export function blockLimit(settings: Record<string, unknown> | undefined, fallback?: number): number | undefined {
  const n = settings?.limit;
  return typeof n === 'number' && n > 0 ? Math.floor(n) : fallback;
}

/** Manual selection ids when source='manual' (else null → use the automatic query). */
export function manualIds(settings: Record<string, unknown> | undefined): string[] | null {
  if (settings?.source !== 'manual') return null;
  const ids = settings?.ids;
  return Array.isArray(ids) && ids.length ? (ids as string[]) : null;
}
