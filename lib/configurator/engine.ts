import type { Locale } from '@/lib/i18n/routing';
import { pick, salePrice } from '@/lib/utils';
import type { OptionGroup, ProductDetail, Selections, SelectionValue } from './types';

/**
 * Pure configurator logic — no React. Computes the live unit price, order total,
 * the human-readable summary, and which required groups are still incomplete.
 * Kept framework-free so it can be reused server-side (cart, order sync) later.
 */

export interface SummaryLine {
  groupId: string;
  label: string; // group title
  value: string; // chosen value, localized
  priceDelta?: number;
}

export interface ComputedConfig {
  unitPrice: number;
  total: number;
  summary: SummaryLine[];
  missingRequired: string[]; // group ids
  valid: boolean;
}

/** Default empty selection for a group (so controlled inputs always have a value). */
export function defaultSelection(group: OptionGroup): SelectionValue {
  switch (group.kind) {
    case 'bed-size': return { kind: 'bed-size' };
    case 'fabric': return { kind: 'fabric' };
    case 'addon-toggle': return { kind: 'addon-toggle', on: false };
    case 'addon-mattress': return { kind: 'addon-mattress' };
    case 'sofa-pieces': return { kind: 'sofa-pieces', pieces: {} };
    case 'frame-color': return { kind: 'frame-color' };
    case 'notes': return { kind: 'notes', text: '' };
  }
}

export function initSelections(product: ProductDetail): Selections {
  const s: Selections = {};
  for (const g of product.groups) s[g.id] = defaultSelection(g);
  return s;
}

function groupDelta(group: OptionGroup, sel: SelectionValue): number {
  switch (group.kind) {
    case 'bed-size': {
      if (sel.kind !== 'bed-size' || !sel.widthId) return 0;
      return group.widths.find((w) => w.id === sel.widthId)?.priceDelta ?? 0;
    }
    case 'addon-toggle':
      return sel.kind === 'addon-toggle' && sel.on ? group.price : 0;
    case 'addon-mattress': {
      if (sel.kind !== 'addon-mattress' || !sel.typeId) return 0;
      return group.types.find((t) => t.id === sel.typeId)?.price ?? 0;
    }
    case 'sofa-pieces': {
      if (sel.kind !== 'sofa-pieces') return 0;
      return group.pieces.reduce(
        (sum, p) => sum + (sel.pieces[p.id]?.qty ?? 0) * p.price,
        0,
      );
    }
    case 'frame-color': {
      if (sel.kind !== 'frame-color' || !sel.swatchId) return 0;
      return group.swatches.find((s) => s.id === sel.swatchId)?.priceDelta ?? 0;
    }
    default:
      return 0;
  }
}

export function isGroupComplete(group: OptionGroup, sel: SelectionValue): boolean {
  return isComplete(group, sel);
}

/** Localized "selected value" string for a group (for the green confirmation bar). */
export function groupSummaryText(group: OptionGroup, sel: SelectionValue, locale: Locale): string | null {
  return groupSummaryValue(group, sel, locale);
}

function isComplete(group: OptionGroup, sel: SelectionValue): boolean {
  switch (group.kind) {
    case 'bed-size': return sel.kind === 'bed-size' && !!sel.widthId && !!sel.lengthId;
    case 'fabric': return sel.kind === 'fabric' && !!sel.catalogId && !!sel.colorId;
    case 'frame-color': return sel.kind === 'frame-color' && !!sel.swatchId;
    case 'sofa-pieces':
      return sel.kind === 'sofa-pieces' && Object.values(sel.pieces).some((p) => p.qty > 0);
    case 'addon-toggle':
    case 'addon-mattress':
    case 'notes':
      return true; // optional by nature
  }
}

function groupSummaryValue(group: OptionGroup, sel: SelectionValue, locale: Locale): string | null {
  switch (group.kind) {
    case 'bed-size': {
      if (sel.kind !== 'bed-size' || !sel.widthId || !sel.lengthId) return null;
      const w = group.widths.find((x) => x.id === sel.widthId);
      const l = group.lengths.find((x) => x.id === sel.lengthId);
      if (!w || !l) return null;
      return `${w.cm} × ${l.cm} ${locale === 'he' ? 'ס״מ' : 'cm'}`;
    }
    case 'fabric': {
      if (sel.kind !== 'fabric' || !sel.catalogId || !sel.colorId) return null;
      const cat = group.catalogs.find((c) => c.id === sel.catalogId);
      const col = cat?.colors.find((c) => c.id === sel.colorId);
      if (!cat || !col) return null;
      return `${pick(cat.name, locale)} · ${pick(col.name, locale)}`;
    }
    case 'addon-toggle':
      return sel.kind === 'addon-toggle' && sel.on ? (locale === 'he' ? 'כן' : 'Yes') : null;
    case 'addon-mattress': {
      if (sel.kind !== 'addon-mattress' || !sel.typeId) return null;
      return pick(group.types.find((t) => t.id === sel.typeId)?.name, locale) || null;
    }
    case 'sofa-pieces': {
      if (sel.kind !== 'sofa-pieces') return null;
      const parts = group.pieces
        .filter((p) => (sel.pieces[p.id]?.qty ?? 0) > 0)
        .map((p) => {
          const e = sel.pieces[p.id];
          const orient = e.orientation
            ? ` (${e.orientation === 'left' ? (locale === 'he' ? 'שמאל' : 'Left') : locale === 'he' ? 'ימין' : 'Right'})`
            : '';
          return `${e.qty}× ${pick(p.name, locale)}${orient}`;
        });
      return parts.length ? parts.join(' · ') : null;
    }
    case 'frame-color': {
      if (sel.kind !== 'frame-color' || !sel.swatchId) return null;
      return pick(group.swatches.find((s) => s.id === sel.swatchId)?.name, locale) || null;
    }
    case 'notes':
      return sel.kind === 'notes' && sel.text.trim() ? sel.text.trim() : null;
  }
}

export function computeConfig(
  product: ProductDetail,
  selections: Selections,
  quantity: number,
  locale: Locale,
): ComputedConfig {
  const base = salePrice(product.basePrice, product.discountPct);
  let unitPrice = base;
  const summary: SummaryLine[] = [];
  const missingRequired: string[] = [];

  for (const group of product.groups) {
    const sel = selections[group.id] ?? defaultSelection(group);
    const delta = groupDelta(group, sel);
    unitPrice += delta;

    if (group.required && !isComplete(group, sel)) missingRequired.push(group.id);

    const value = groupSummaryValue(group, sel, locale);
    if (value) {
      summary.push({
        groupId: group.id,
        label: pick(group.title, locale),
        value,
        priceDelta: delta || undefined,
      });
    }
  }

  return {
    unitPrice,
    total: unitPrice * quantity,
    summary,
    missingRequired,
    valid: missingRequired.length === 0,
  };
}
