import type { LocalizedText } from '@/lib/utils';

/**
 * Configurator Engine — type system.
 *
 * The configurator is DATA-DRIVEN, never hardcoded. A product carries a list of
 * `OptionGroup`s; each group's `kind` decides its UI + pricing behavior. The
 * frontend renders only the groups assigned to the product, so the same engine
 * serves beds, sofas, chairs, tables, etc. When the admin/CMS phase lands, it
 * simply persists these same shapes — no page redesign. (scope §"CMS READY")
 */

export type ProductType = 'bed' | 'sofa' | 'chair' | 'table' | 'other';

// ── Fabric catalog system ────────────────────────────────────
// Master library lives globally; each product picks which catalogs + which
// colors are available (available | out_of_stock). Hidden colors are simply
// omitted from the product's catalog copy.

export type ColorStatus = 'available' | 'out_of_stock';

export interface FabricColor {
  id: string;
  name: LocalizedText;
  code: string; // manufacturer color code, e.g. "VL-204"
  hex: string; // swatch color
  status: ColorStatus;
  popular?: boolean; // shown as a quick swatch on the product page (vs. only in the full-catalog modal)
}

export interface FabricCatalog {
  id: string;
  name: LocalizedText;
  textureImage: string; // focused texture shot for the modal
  fullCatalogImage: string; // single image of all colors + codes
  description?: LocalizedText;
  colors: FabricColor[];
}

// ── Option groups (discriminated union by `kind`) ────────────

interface BaseGroup {
  id: string;
  title: LocalizedText;
  required?: boolean;
}

/** CMS-supplied name for a specific width × length combination (e.g. 180 × 200 = King). */
export interface SizeLabelEntry {
  widthCm: number;
  lengthCm: number;
  label: LocalizedText;
}

/** Bed size: width (drives price) + length dropdowns → combined display. */
export interface BedSizeGroup extends BaseGroup {
  kind: 'bed-size';
  widths: { id: string; label: LocalizedText; cm: number; priceDelta: number }[];
  lengths: { id: string; label: LocalizedText; cm: number }[];
  /** Optional CMS-supplied name map (widthCm × lengthCm → label, e.g. "King"). */
  sizeLabels?: SizeLabelEntry[];
}

/** Catalog-based fabric + color picker. `catalogs` is already product-filtered. */
export interface FabricGroup extends BaseGroup {
  kind: 'fabric';
  catalogs: FabricCatalog[];
}

/** Simple yes/no add-on with a flat price (e.g. storage). */
export interface ToggleAddonGroup extends BaseGroup {
  kind: 'addon-toggle';
  price: number;
  description?: LocalizedText;
  previewImage?: string;
}

/** Mattress add-on: opens a modal; types auto-filtered by chosen bed size. */
export interface MattressGroup extends BaseGroup {
  kind: 'addon-mattress';
  types: {
    id: string;
    name: LocalizedText;
    image: string;
    description?: LocalizedText;
    price: number;
    widthIds: string[]; // compatible bed-size width ids
  }[];
}

/** Modular sofa pieces with quantity, optional custom dims + orientation. */
export interface SofaPiecesGroup extends BaseGroup {
  kind: 'sofa-pieces';
  pieces: {
    id: string;
    name: LocalizedText;
    image: string;
    price: number;
    dims: { length: number; depth: number; height: number };
    needsOrientation?: boolean; // L / U shapes
    customDims?: { length: [number, number]; depth: [number, number]; height: [number, number] };
  }[];
}

/** Frame / chassis / leg finish swatches (chairs, tables). */
export interface FrameColorGroup extends BaseGroup {
  kind: 'frame-color';
  swatches: { id: string; name: LocalizedText; hex: string; image?: string; priceDelta: number }[];
}

/** Free-text customer note. */
export interface NotesGroup extends BaseGroup {
  kind: 'notes';
  placeholder?: LocalizedText;
}

export type OptionGroup =
  | BedSizeGroup
  | FabricGroup
  | ToggleAddonGroup
  | MattressGroup
  | SofaPiecesGroup
  | FrameColorGroup
  | NotesGroup;

// ── Product tabs (Dimensions w/ zoom + rich-text tabs) ───────

export interface ProductTab {
  id: string;
  title: LocalizedText;
  kind: 'rich' | 'dimensions';
  content?: LocalizedText; // rich-text (kept as plain string per locale for now)
  images?: string[]; // dimension drawings (click-to-zoom)
}

// ── Full product detail ──────────────────────────────────────

export interface ProductDetail {
  id: string;
  slug: string;
  type: ProductType;
  sku: string;
  name: LocalizedText;
  subtitle?: LocalizedText;
  description: LocalizedText;
  basePrice: number;
  discountPct?: number | null;
  rating: number;
  reviewCount: number;
  gallery: string[];
  groups: OptionGroup[];
  tabs: ProductTab[];
  deliveryDays: number;
  faq?: { q: LocalizedText; a: LocalizedText }[];
}

// ── Live selection state (one entry per group id) ────────────

export type SelectionValue =
  | { kind: 'bed-size'; widthId?: string; lengthId?: string }
  | { kind: 'fabric'; catalogId?: string; colorId?: string }
  | { kind: 'addon-toggle'; on: boolean }
  | { kind: 'addon-mattress'; typeId?: string }
  | {
      kind: 'sofa-pieces';
      pieces: Record<
        string,
        { qty: number; orientation?: 'left' | 'right'; custom?: { length: number; depth: number; height: number } }
      >;
    }
  | { kind: 'frame-color'; swatchId?: string }
  | { kind: 'notes'; text: string };

export type Selections = Record<string, SelectionValue>;
