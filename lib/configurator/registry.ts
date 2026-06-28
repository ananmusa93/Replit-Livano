import type { Locale } from '@/lib/i18n/routing';
import { pick, type LocalizedText } from '@/lib/utils';
import type {
  AddonsGroup,
  AddonsSelection,
  AddonItem,
  ConfiguratorGroup,
  FabricGroup,
  FabricSelection,
  NotesGroup,
  Selections,
  SelectionValue,
  SizeGroup,
  SizeSelection,
} from './types';

/**
 * Configurator ENGINE REGISTRY — the plugin spine (scope doc: "The architecture
 * must be plugin-like. Adding a new engine should only require creating it,
 * registering it and enabling it — no redesign").
 *
 * Each `GroupKind` registers ONE {@link EngineDef} that owns ALL of that engine's
 * per-kind behavior in one place:
 *   • `toGroup`       — build the storefront ConfiguratorGroup from a product's
 *                       config + the resolved global libraries (the DB read path).
 *   • `initSelection` — the default live selection when the page opens.
 *   • `priceLines`    — per-unit price delta + summary lines + price-on-request.
 *   • `isComplete`    — completion check for required-section validation.
 *   • `defaults`      — section "chrome" (title / required / prompts / placeholder)
 *                       that isn't part of the option libraries.
 *
 * `engine.ts` (pricing/init/validation) and the DB loader both dispatch through
 * this registry instead of hard-coded switches, so a new engine is additive.
 *
 * The chrome defaults below reproduce the in-repo seed (`defaultBedGroups()`)
 * EXACTLY, so reading a backfilled product from the DB yields the identical
 * storefront groups — a zero-visual-change cutover.
 *
 * Pure module: no React, no server-only imports — safe on both client and server.
 */

export interface SummaryLine {
  groupId: string;
  label: string;
  value: string;
  priceDelta: number;
}

/* ── Per-product config (the `products.configurator` jsonb, Layer 2) ──── */
export interface ConfiguratorConfig {
  size?: { enabled: boolean; engineId?: string | null };
  fabric?: { enabled: boolean; catalogIds?: string[] };
  addons?: { enabled: boolean; addonIds?: string[] };
  notes?: { enabled: boolean };
  /** Handled by the product_tabs path, not a configurator group. */
  details?: { enabled: boolean; tabs?: string[] };
}

/* ── Resolved global libraries (fetched + ordered by the loader) ──────── */
export interface SizeEngineConfig {
  widthLabel: LocalizedText;
  lengthLabel: LocalizedText;
  selectedLabel?: LocalizedText;
  widths: { cm: number; priceDelta: number; default?: boolean }[];
  lengths: { cm: number; priceDelta?: number; default?: boolean }[];
  nameRules?: { maxWidthCm: number; label: LocalizedText }[];
  allowOther?: boolean;
}
export interface FabricCatalogLib {
  slug: string;
  name: LocalizedText;
  description?: LocalizedText;
  tags?: LocalizedText[];
  fullImage?: string;
  colors: {
    id: string;
    code: string;
    name: LocalizedText;
    hex: string;
    status?: 'available' | 'out_of_stock';
    priceDelta?: number;
    default?: boolean;
  }[];
}
export interface AddonLib {
  slug: string;
  name: LocalizedText;
  description?: LocalizedText;
  category?: LocalizedText;
  price: number;
  icon?: string;
  image?: string;
  picker?: boolean;
  addLabel?: LocalizedText;
  changeLabel?: LocalizedText;
}

export interface ConfiguratorLibraries {
  sizeEngine?: { config: SizeEngineConfig } | null;
  fabricCatalogs?: FabricCatalogLib[];
  addons?: AddonLib[];
}

export interface BuildContext {
  config: ConfiguratorConfig;
  libraries: ConfiguratorLibraries;
}

/* ── Label helpers (re-exported by engine.ts for backward compat) ─────── */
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

export function fabricLabel(group: FabricGroup, sel: FabricSelection | undefined, locale: Locale): string | null {
  if (!sel?.catalogId || !sel?.colorId) return null;
  const catalog = group.catalogs.find((c) => c.id === sel.catalogId);
  const color = catalog?.colors.find((c) => c.id === sel.colorId);
  if (!catalog || !color) return null;
  return `${pick(catalog.name, locale)} – ${color.code} ${pick(color.name, locale)}`;
}

const notSelected = (locale: Locale) => (locale === 'he' ? 'לא נבחר' : 'Not selected');

/* ── EngineDef contract ───────────────────────────────────────────────── */
export interface EngineDef<G extends ConfiguratorGroup = ConfiguratorGroup, S extends SelectionValue = SelectionValue> {
  kind: G['kind'];
  /** Build the storefront group from the product config + resolved libraries (DB read path). Returns null when the section is disabled or unresolved. */
  toGroup(ctx: BuildContext): G | null;
  /** Default live selection when the configurator opens. */
  initSelection(group: G): S;
  /** Per-unit price delta + summary lines + price-on-request flag. */
  priceLines(group: G, sel: SelectionValue | undefined, locale: Locale): { delta: number; lines: SummaryLine[]; priceOnRequest: boolean };
  /** Completion check (drives required-section validation). */
  isComplete(group: G, sel: SelectionValue | undefined): boolean;
}

/* ── Chrome defaults — reproduce defaultBedGroups() exactly ───────────── */
const SIZE_DEFAULTS = {
  title: { he: 'מידה', en: 'Size' } as LocalizedText,
  required: true,
};
const FABRIC_DEFAULTS = {
  title: { he: 'בד וצבע', en: 'Fabric & Color' } as LocalizedText,
  required: true,
  catalogPrompt: { he: 'בחר קטלוג בדים', en: 'Choose a Fabric Catalog' } as LocalizedText,
  catalogHint: { he: 'לחץ על שם קטלוג כדי לראות את הצבעים שלו.', en: 'Click a catalog name to view its colors.' } as LocalizedText,
  selectedLabel: { he: 'בד וצבע נבחרים', en: 'Selected Fabric & Color' } as LocalizedText,
};
const ADDONS_DEFAULTS = {
  title: { he: 'תוספות', en: 'Add-ons' } as LocalizedText,
  required: true,
};
const NOTES_DEFAULTS = {
  title: { he: 'הערות', en: 'Notes' } as LocalizedText,
  placeholder: { he: 'הוסף בקשות מיוחדות או הערות לגבי ההזמנה...', en: 'Add any special requests or notes about your order...' } as LocalizedText,
};

/* ── Size engine ──────────────────────────────────────────────────────── */
const sizeEngine: EngineDef<SizeGroup, SizeSelection> = {
  kind: 'size',
  toGroup({ config, libraries }) {
    if (!config.size?.enabled || !libraries.sizeEngine) return null;
    const c = libraries.sizeEngine.config;
    return {
      id: 'size',
      kind: 'size',
      title: SIZE_DEFAULTS.title,
      required: SIZE_DEFAULTS.required,
      widthLabel: c.widthLabel,
      lengthLabel: c.lengthLabel,
      selectedLabel: c.selectedLabel,
      widths: c.widths.map((w) => ({ cm: w.cm, priceDelta: w.priceDelta, default: w.default })),
      lengths: c.lengths.map((l) => ({ cm: l.cm, priceDelta: l.priceDelta, default: l.default })),
      nameRules: c.nameRules?.map((r) => ({ maxWidthCm: r.maxWidthCm, label: r.label })),
      allowOther: c.allowOther,
    };
  },
  initSelection(group) {
    const w = group.widths.find((x) => x.default)?.cm;
    const l = group.lengths.find((x) => x.default)?.cm;
    return { kind: 'size', widthCm: w, lengthCm: l };
  },
  priceLines(group, sel, locale) {
    const s = sel?.kind === 'size' ? sel : undefined;
    const width = group.widths.find((w) => w.cm === s?.widthCm);
    const length = group.lengths.find((l) => l.cm === s?.lengthCm);
    const delta = (width?.priceDelta ?? 0) + (length?.priceDelta ?? 0);
    const priceOnRequest = !!(s && ((s.widthOther && s.widthCm) || (s.lengthOther && s.lengthCm)));
    const label = sizeLabel(group, s, locale);
    return {
      delta,
      priceOnRequest,
      lines: [{ groupId: group.id, label: pick(group.title, locale), value: label ?? notSelected(locale), priceDelta: delta }],
    };
  },
  isComplete(_group, sel) {
    return sel?.kind === 'size' && !!sel.widthCm && !!sel.lengthCm;
  },
};

/* ── Fabric engine ────────────────────────────────────────────────────── */
const fabricEngine: EngineDef<FabricGroup, FabricSelection> = {
  kind: 'fabric',
  toGroup({ config, libraries }) {
    if (!config.fabric?.enabled) return null;
    const cats = libraries.fabricCatalogs ?? [];
    if (!cats.length) return null;
    return {
      id: 'fabric',
      kind: 'fabric',
      title: FABRIC_DEFAULTS.title,
      required: FABRIC_DEFAULTS.required,
      catalogPrompt: FABRIC_DEFAULTS.catalogPrompt,
      catalogHint: FABRIC_DEFAULTS.catalogHint,
      selectedLabel: FABRIC_DEFAULTS.selectedLabel,
      catalogs: cats.map((cat) => ({
        id: cat.slug,
        name: cat.name,
        description: cat.description,
        tags: cat.tags,
        fullImage: cat.fullImage,
        colors: cat.colors.map((col) => ({
          id: col.id,
          code: col.code,
          name: col.name,
          hex: col.hex,
          status: col.status,
          priceDelta: col.priceDelta,
          default: col.default,
        })),
      })),
    };
  },
  initSelection(group) {
    let catalogId: string | undefined;
    let colorId: string | undefined;
    for (const c of group.catalogs) {
      const def = c.colors.find((col) => col.default);
      if (def) {
        catalogId = c.id;
        colorId = def.id;
        break;
      }
    }
    return { kind: 'fabric', catalogId, colorId };
  },
  priceLines(group, sel, locale) {
    const s = sel?.kind === 'fabric' ? sel : undefined;
    const catalog = group.catalogs.find((c) => c.id === s?.catalogId);
    const color = catalog?.colors.find((c) => c.id === s?.colorId);
    const delta = color?.priceDelta ?? 0;
    const label = fabricLabel(group, s, locale);
    return {
      delta,
      priceOnRequest: false,
      lines: [{ groupId: group.id, label: pick(group.title, locale), value: label ?? notSelected(locale), priceDelta: delta }],
    };
  },
  isComplete(_group, sel) {
    return sel?.kind === 'fabric' && !!sel.catalogId && !!sel.colorId;
  },
};

/* ── Add-ons engine ───────────────────────────────────────────────────── */
const addonsEngine: EngineDef<AddonsGroup, AddonsSelection> = {
  kind: 'addons',
  toGroup({ config, libraries }) {
    if (!config.addons?.enabled) return null;
    const items = libraries.addons ?? [];
    if (!items.length) return null;
    return {
      id: 'addons',
      kind: 'addons',
      title: ADDONS_DEFAULTS.title,
      required: ADDONS_DEFAULTS.required,
      items: items.map((a): AddonItem => ({
        id: a.slug,
        category: a.category ?? { he: '', en: '' },
        icon: a.icon === 'package' || a.icon === 'bed' || a.icon === 'sparkles' ? a.icon : undefined,
        image: a.image,
        title: a.name,
        description: a.description,
        price: a.price,
        picker: a.picker,
        addLabel: a.addLabel,
        changeLabel: a.changeLabel,
      })),
    };
  },
  initSelection() {
    return { kind: 'addons', choices: {} };
  },
  priceLines(group, sel, locale) {
    const s = sel?.kind === 'addons' ? sel : undefined;
    let delta = 0;
    const lines: SummaryLine[] = [];
    for (const item of group.items) {
      const choice = s?.choices[item.id];
      const on = choice === 'yes';
      if (on) delta += item.price;
      const value =
        choice === undefined ? notSelected(locale) : on ? pick(item.title, locale) : locale === 'he' ? 'לא' : 'No';
      lines.push({ groupId: `${group.id}:${item.id}`, label: pick(item.category, locale), value, priceDelta: on ? item.price : 0 });
    }
    return { delta, lines, priceOnRequest: false };
  },
  isComplete(group, sel) {
    // Matches the original isGroupComplete: only a REQUIRED add-ons group must be
    // fully answered; otherwise it is always "complete".
    if (!group.required) return true;
    return sel?.kind === 'addons' && group.items.every((it) => (sel as AddonsSelection).choices[it.id] !== undefined);
  },
};

/* ── Notes engine ─────────────────────────────────────────────────────── */
const notesEngine: EngineDef<NotesGroup, { kind: 'notes'; text: string }> = {
  kind: 'notes',
  toGroup({ config }) {
    if (!config.notes?.enabled) return null;
    return { id: 'notes', kind: 'notes', title: NOTES_DEFAULTS.title, placeholder: NOTES_DEFAULTS.placeholder };
  },
  initSelection() {
    return { kind: 'notes', text: '' };
  },
  priceLines() {
    return { delta: 0, lines: [], priceOnRequest: false };
  },
  isComplete() {
    return true; // notes are never required
  },
};

/* ── The registry + fixed section order ───────────────────────────────── */
export const ENGINES: Record<string, EngineDef<any, any>> = {
  size: sizeEngine,
  fabric: fabricEngine,
  addons: addonsEngine,
  notes: notesEngine,
};

/** Display order of configurator sections (Size → Fabric → Add-ons → Notes). */
export const ENGINE_ORDER = ['size', 'fabric', 'addons', 'notes'] as const;

export function getEngine(kind: string): EngineDef | undefined {
  return ENGINES[kind];
}

/**
 * Build the full configurator group list for a product from its config + the
 * resolved libraries — the DB read path. Returns the resolved groups, which MAY
 * be empty: an explicitly-authored product that disables every section renders no
 * configurator (the array is empty), NOT the seed template. The seed fallback is
 * reserved for products with NO config at all / a load error — that decision is
 * made by the caller (configurator-loader), which only reaches here for a present,
 * successfully-loaded config.
 */
export function buildGroupsFromConfig(ctx: BuildContext): ConfiguratorGroup[] {
  const groups: ConfiguratorGroup[] = [];
  for (const kind of ENGINE_ORDER) {
    const g = ENGINES[kind].toGroup(ctx);
    if (g) groups.push(g);
  }
  return groups;
}

/** Init the live selection state for a product's groups (dispatches per kind). */
export function buildInitialSelections(groups: ConfiguratorGroup[]): Selections {
  const sel: Selections = {};
  for (const g of groups) {
    const def = ENGINES[g.kind];
    if (def) sel[g.id] = def.initSelection(g as any);
  }
  return sel;
}
