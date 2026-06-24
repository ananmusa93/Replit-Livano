import type { LocalizedText } from '@/lib/utils';

/**
 * Configurator Engine — lean, data-driven type system.
 *
 * A product carries a list of `ConfiguratorGroup`s; each group's `kind` decides
 * its UI + pricing. The frontend renders only the groups assigned to the product,
 * so the same engine serves beds, sofas, etc. CMS/admin persists these same shapes.
 *
 * Mirrors the Lovable "Valencia" design: Size → Fabric & Color → Add-ons → Notes.
 */

export type GroupKind = 'size' | 'fabric' | 'addons' | 'notes';

interface BaseGroup {
  id: string;
  kind: GroupKind;
  title: LocalizedText;
  required?: boolean;
}

// ── 1. Size (width + length dropdowns → combined label) ──────────────
export interface SizeWidth {
  cm: number;
  priceDelta: number;
  default?: boolean;
}
export interface SizeLength {
  cm: number;
  priceDelta?: number;
  default?: boolean;
}
/** First rule whose `maxWidthCm` >= chosen width wins → its label (King, Queen…). */
export interface SizeNameRule {
  maxWidthCm: number;
  label: LocalizedText;
}
export interface SizeGroup extends BaseGroup {
  kind: 'size';
  widthLabel: LocalizedText;
  lengthLabel: LocalizedText;
  selectedLabel?: LocalizedText; // "Selected Size"
  widths: SizeWidth[];
  lengths: SizeLength[];
  nameRules?: SizeNameRule[];
}

// ── 2. Fabric & Color (catalog chips → color modal) ──────────────────
export type ColorStatus = 'available' | 'out_of_stock';
export interface FabricColor {
  id: string;
  name: LocalizedText; // e.g. "Velvet 1"
  sub: LocalizedText; // e.g. "Ivory"
  hex: string;
  status?: ColorStatus;
  priceDelta?: number;
  default?: boolean;
}
export interface FabricCatalog {
  id: string;
  name: LocalizedText;
  colors: FabricColor[];
}
export interface FabricGroup extends BaseGroup {
  kind: 'fabric';
  catalogPrompt: LocalizedText; // "Choose a Fabric Catalog"
  catalogHint?: LocalizedText; // "Click a catalog name to view its colors."
  selectedLabel?: LocalizedText; // "Selected Fabric & Color"
  catalogs: FabricCatalog[];
}

// ── 3. Add-ons (toggleable extras) ───────────────────────────────────
export type AddonIcon = 'package' | 'bed' | 'sparkles';
export interface AddonItem {
  id: string;
  category: LocalizedText; // "Storage" / "Mattress"
  icon?: AddonIcon;
  image?: string;
  title: LocalizedText;
  description?: LocalizedText;
  price: number;
  defaultOn?: boolean;
  changeable?: boolean; // shows a "Change …" button (e.g. mattress)
  changeLabel?: LocalizedText;
}
export interface AddonsGroup extends BaseGroup {
  kind: 'addons';
  items: AddonItem[];
}

// ── 4. Notes (free text) ─────────────────────────────────────────────
export interface NotesGroup extends BaseGroup {
  kind: 'notes';
  placeholder: LocalizedText;
}

export type ConfiguratorGroup = SizeGroup | FabricGroup | AddonsGroup | NotesGroup;

// ── Social proof + content (page sections below the configurator) ──────
export interface ProductReview {
  id: string;
  name: string;
  rating: number; // 0–5
  text: LocalizedText;
  images?: string[];
}
export interface ReviewSummary {
  average: number;
  total: number;
  /** Counts for 5★, 4★, 3★, 2★, 1★ in that order. */
  counts: [number, number, number, number, number];
}
export interface ProductTab {
  id: string;
  label: LocalizedText;
  body?: LocalizedText;
  bullets?: LocalizedText[];
  showDimensions?: boolean; // renders the dimensions diagram
}

// ── Full product detail ──────────────────────────────────────────────
export interface ProductDetail {
  id: string;
  slug: string;
  sku: string;
  name: LocalizedText;
  subtitle?: LocalizedText;
  description: LocalizedText;
  basePrice: number; // list price (before discount, before option deltas)
  discountPct?: number | null;
  rating: number;
  reviewCount: number;
  gallery: string[];
  groups: ConfiguratorGroup[];
  deliveryDays?: number;
  productionDays?: [number, number]; // production window (min, max) days
  highlights?: LocalizedText[]; // bullet points
  realHomes?: string[]; // "Real customers, real homes" images
  reviews?: ProductReview[]; // displayed review cards
  reviewSummary?: ReviewSummary; // score + breakdown
  tabs?: ProductTab[]; // content tabs (description, dimensions, …)
}

// ── Live selection state (one entry per group id) ─────────────────────
export interface SizeSelection {
  kind: 'size';
  widthCm?: number;
  lengthCm?: number;
}
export interface FabricSelection {
  kind: 'fabric';
  catalogId?: string;
  colorId?: string;
}
export interface AddonsSelection {
  kind: 'addons';
  on: Record<string, boolean>;
}
export interface NotesSelection {
  kind: 'notes';
  text: string;
}
export type SelectionValue =
  | SizeSelection
  | FabricSelection
  | AddonsSelection
  | NotesSelection;
export type Selections = Record<string, SelectionValue>;
