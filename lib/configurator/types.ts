import type { DiscountType, LocalizedText } from '@/lib/utils';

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
  allowOther?: boolean; // adds an "Other" option → free custom cm input
}

// ── 2. Fabric & Color (catalog chips → full catalog modal) ───────────
export type ColorStatus = 'available' | 'out_of_stock';
export interface FabricColor {
  id: string;
  code: string; // catalog code, e.g. "05"
  name: LocalizedText; // e.g. "Sand"
  hex: string;
  status?: ColorStatus;
  priceDelta?: number;
  default?: boolean;
}
export interface FabricCatalog {
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  tags?: LocalizedText[];
  fullImage?: string; // full catalog swatch image (shown in the modal)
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
  picker?: boolean; // image opens a picker modal (e.g. mattress)
  addLabel?: LocalizedText; // "Yes" replacement when inactive (e.g. "Add Mattress")
  changeLabel?: LocalizedText; // "Change …" button shown when selected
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
export interface ReviewMedia {
  type: 'image' | 'video';
  url: string; // storage path or absolute URL (resolved via imageUrl())
}
export interface ProductReview {
  id: string;
  name: string;
  email?: string;
  city?: string;
  rating: number; // 0–5
  text: LocalizedText;
  images?: string[]; // legacy seed images (rendered as images)
  media?: ReviewMedia[]; // admin-attached pictures + video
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
  image?: string; // optional attached image (diagram / illustration); overrides the built-in diagram
  showDimensions?: boolean; // renders the built-in dimensions diagram (when no image)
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
  discountType?: DiscountType | null;
  discountValue?: number | null;
  /** @deprecated legacy percentage-only field; read via resolveDiscount(). */
  discountPct?: number | null;
  rating: number;
  reviewCount: number;
  gallery: string[];
  groups: ConfiguratorGroup[];
  deliveryDays?: number;
  productionDays?: [number, number]; // production window (min, max) days
  highlights?: LocalizedText[]; // bullet points
  realHomes?: string[]; // "Real customers, real homes" images
  reviews?: ProductReview[]; // displayed review cards (score/breakdown derived from these)
  tabs?: ProductTab[]; // content tabs (description, dimensions, …)
}

// ── Live selection state (one entry per group id) ─────────────────────
export interface SizeSelection {
  kind: 'size';
  widthCm?: number;
  lengthCm?: number;
  widthOther?: boolean; // "Other" selected for width → widthCm is a custom value
  lengthOther?: boolean;
}
export interface FabricSelection {
  kind: 'fabric';
  catalogId?: string;
  colorId?: string;
}
export interface AddonsSelection {
  kind: 'addons';
  /** Per-item answer; a missing key means "not selected yet". */
  choices: Record<string, 'yes' | 'no'>;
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
