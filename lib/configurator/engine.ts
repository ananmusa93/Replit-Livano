import type { Locale } from '@/lib/i18n/routing';
import { discountAmount, resolveDiscount } from '@/lib/utils';
import type { ConfiguratorGroup, ProductDetail, Selections } from './types';
import { ENGINES, buildInitialSelections, fabricLabel, sizeLabel, sizeName, type SummaryLine } from './registry';

/**
 * Configurator pricing/validation engine. The per-kind behavior lives in the
 * ENGINE REGISTRY (lib/configurator/registry.ts); this module just orchestrates
 * the registry across a product's groups (init → price → validate). Adding a new
 * engine kind needs NO change here — only a new registry entry.
 *
 * Label helpers (sizeLabel/fabricLabel/sizeName) are re-exported from the registry
 * for backward-compatible imports.
 */

export type { SummaryLine };
export { sizeLabel, fabricLabel, sizeName };

export interface ComputedConfig {
  /** List unit price = product.basePrice + all per-unit option deltas. */
  listUnit: number;
  /** Sum of per-unit option deltas (size/fabric/add-ons). */
  optionsDelta: number;
  /** listUnit * quantity (pre-discount). */
  subtotal: number;
  /** Currency amount discounted (type-aware: percentage or fixed, per unit × qty). */
  discount: number;
  /** subtotal - discount. */
  total: number;
  summary: SummaryLine[];
  missingRequired: string[]; // group ids still incomplete
  valid: boolean;
  /** A custom ("Other") size is selected → the auto total is not authoritative. */
  priceOnRequest: boolean;
}

/* ── Default selections from the data (so the page opens "configured") ── */
export function initSelections(product: ProductDetail): Selections {
  return buildInitialSelections(product.groups);
}

/* ── Completion check (delegates to the engine registry) ────────────────── */
export function isGroupComplete(group: ConfiguratorGroup, sel: Selections[string] | undefined): boolean {
  return ENGINES[group.kind]?.isComplete(group as any, sel) ?? true;
}

/* ── Main compute (delegates per-kind pricing to the engine registry) ──── */
export function computeConfig(
  product: ProductDetail,
  selections: Selections,
  quantity: number,
  locale: Locale,
): ComputedConfig {
  let optionsDelta = 0;
  let priceOnRequest = false;
  const summary: SummaryLine[] = [];
  const missingRequired: string[] = [];

  for (const g of product.groups) {
    const def = ENGINES[g.kind];
    if (!def) continue;
    const sel = selections[g.id];
    const { delta, lines, priceOnRequest: por } = def.priceLines(g as any, sel, locale);
    optionsDelta += delta;
    if (por) priceOnRequest = true;
    summary.push(...lines);
    if (g.required && !def.isComplete(g as any, sel)) missingRequired.push(g.id);
  }

  const listUnit = product.basePrice + optionsDelta;
  const subtotal = listUnit * quantity;
  // Discount is computed PER UNIT (on the configured list-unit price, incl. option
  // deltas) and multiplied by quantity — so a percentage and a fixed (₪) amount
  // are both applied consistently and match the per-unit price the cards show.
  const discount = discountAmount(listUnit, resolveDiscount(product)) * quantity;
  const total = subtotal - discount;

  return {
    listUnit,
    optionsDelta,
    subtotal,
    discount,
    total,
    summary,
    missingRequired,
    valid: missingRequired.length === 0,
    priceOnRequest,
  };
}
