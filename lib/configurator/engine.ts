import type { Locale } from '@/lib/i18n/routing';
import { discountAmount, pick, resolveDiscount } from '@/lib/utils';
import type {
  AddonsGroup,
  AddonsSelection,
  ConfiguratorGroup,
  FabricGroup,
  FabricSelection,
  ProductDetail,
  Selections,
  SizeGroup,
  SizeSelection,
} from './types';

export interface SummaryLine {
  groupId: string;
  label: string; // group title (localized)
  value: string; // chosen value text (localized)
  priceDelta: number; // per-unit delta this line adds to the list price
}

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
  const sel: Selections = {};
  for (const g of product.groups) {
    switch (g.kind) {
      case 'size': {
        const w = g.widths.find((x) => x.default)?.cm;
        const l = g.lengths.find((x) => x.default)?.cm;
        sel[g.id] = { kind: 'size', widthCm: w, lengthCm: l };
        break;
      }
      case 'fabric': {
        let catalogId: string | undefined;
        let colorId: string | undefined;
        for (const c of g.catalogs) {
          const def = c.colors.find((col) => col.default);
          if (def) {
            catalogId = c.id;
            colorId = def.id;
            break;
          }
        }
        sel[g.id] = { kind: 'fabric', catalogId, colorId };
        break;
      }
      case 'addons': {
        sel[g.id] = { kind: 'addons', choices: {} };
        break;
      }
      case 'notes':
        sel[g.id] = { kind: 'notes', text: '' };
        break;
    }
  }
  return sel;
}

/* ── Size helpers ──────────────────────────────────────────────────── */
export function sizeName(group: SizeGroup, widthCm: number, locale: Locale): string {
  if (!group.nameRules?.length) return '';
  const rule = group.nameRules.find((r) => widthCm <= r.maxWidthCm) ?? group.nameRules[group.nameRules.length - 1];
  return rule ? pick(rule.label, locale) : '';
}

export function sizeLabel(group: SizeGroup, sel: SizeSelection | undefined, locale: Locale): string | null {
  if (!sel?.widthCm || !sel?.lengthCm) return null;
  const unit = locale === 'he' ? 'ס״מ' : 'cm';
  const name = sizeName(group, sel.widthCm, locale);
  return `${sel.widthCm} × ${sel.lengthCm} ${unit}${name ? ` (${name})` : ''}`;
}

/* ── Fabric helpers ────────────────────────────────────────────────── */
export function fabricLabel(group: FabricGroup, sel: FabricSelection | undefined, locale: Locale): string | null {
  if (!sel?.catalogId || !sel?.colorId) return null;
  const catalog = group.catalogs.find((c) => c.id === sel.catalogId);
  const color = catalog?.colors.find((c) => c.id === sel.colorId);
  if (!catalog || !color) return null;
  return `${pick(catalog.name, locale)} – ${color.code} ${pick(color.name, locale)}`;
}

/* ── Completion checks ─────────────────────────────────────────────── */
export function isGroupComplete(group: ConfiguratorGroup, sel: Selections[string] | undefined): boolean {
  switch (group.kind) {
    case 'size':
      return sel?.kind === 'size' && !!sel.widthCm && !!sel.lengthCm;
    case 'fabric':
      return sel?.kind === 'fabric' && !!sel.catalogId && !!sel.colorId;
    case 'addons':
      // A required add-ons group needs every item answered (Yes or No).
      if (!group.required) return true;
      return sel?.kind === 'addons' && group.items.every((it) => sel.choices[it.id] !== undefined);
    default:
      return true; // notes are never "required"
  }
}

/* ── Main compute ──────────────────────────────────────────────────── */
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
    const sel = selections[g.id];

    if (g.kind === 'size') {
      const s = sel?.kind === 'size' ? sel : undefined;
      const width = g.widths.find((w) => w.cm === s?.widthCm);
      const length = g.lengths.find((l) => l.cm === s?.lengthCm);
      const delta = (width?.priceDelta ?? 0) + (length?.priceDelta ?? 0);
      optionsDelta += delta;
      // Custom ("Other") dimensions can't be auto-priced → quote on request.
      if (s && ((s.widthOther && s.widthCm) || (s.lengthOther && s.lengthCm))) priceOnRequest = true;
      const label = sizeLabel(g as SizeGroup, s, locale);
      summary.push({
        groupId: g.id,
        label: pick(g.title, locale),
        value: label ?? (locale === 'he' ? 'לא נבחר' : 'Not selected'),
        priceDelta: delta,
      });
      if (g.required && !isGroupComplete(g, sel)) missingRequired.push(g.id);
    }

    if (g.kind === 'fabric') {
      const s = sel?.kind === 'fabric' ? sel : undefined;
      const catalog = (g as FabricGroup).catalogs.find((c) => c.id === s?.catalogId);
      const color = catalog?.colors.find((c) => c.id === s?.colorId);
      const delta = color?.priceDelta ?? 0;
      optionsDelta += delta;
      const label = fabricLabel(g as FabricGroup, s, locale);
      summary.push({
        groupId: g.id,
        label: pick(g.title, locale),
        value: label ?? (locale === 'he' ? 'לא נבחר' : 'Not selected'),
        priceDelta: delta,
      });
      if (g.required && !isGroupComplete(g, sel)) missingRequired.push(g.id);
    }

    if (g.kind === 'addons') {
      const s = sel?.kind === 'addons' ? (sel as AddonsSelection) : undefined;
      for (const item of (g as AddonsGroup).items) {
        const choice = s?.choices[item.id];
        const on = choice === 'yes';
        if (on) optionsDelta += item.price;
        const value =
          choice === undefined
            ? locale === 'he' ? 'לא נבחר' : 'Not selected'
            : on
            ? pick(item.title, locale)
            : locale === 'he' ? 'לא' : 'No';
        summary.push({
          groupId: `${g.id}:${item.id}`,
          label: pick(item.category, locale),
          value,
          priceDelta: on ? item.price : 0,
        });
      }
      if (g.required && !isGroupComplete(g, sel)) missingRequired.push(g.id);
    }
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
