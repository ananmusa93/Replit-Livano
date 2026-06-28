import type { LocalizedText } from '@/lib/utils';

/**
 * Product Information Engine — the tab-kind registry + the shared tab shape.
 *
 * The "Product Information" section is a list of tabs. Each tab has a `key` that
 * picks a KIND from this registry (default bilingual label + which editor fields
 * it shows). Adding a new tab kind = one registry entry (plugin-like) — no editor
 * or renderer redesign.
 *
 * v1 "rich content" = a multi-line bilingual body + an optional bilingual bullet
 * list (the stack has no WYSIWYG editor). The `dimensions` kind additionally
 * offers the built-in diagram toggle. Any tab may attach an image.
 *
 * Pure config module (LocalizedText only) — safe on client + server. Shared by the
 * product editor's Information tab, the Template editor, and the storefront map.
 */

export type ProductInfoTabKindId = 'rich' | 'dimensions';

export interface ProductInfoTabDef {
  key: string;
  label: LocalizedText; // default tab title (overridable per product/template)
  kind: ProductInfoTabKindId;
}

/** The standard tabs. Order here is the default add / template order. */
export const PRODUCT_INFO_TABS: ProductInfoTabDef[] = [
  { key: 'description', label: { he: 'תיאור', en: 'Description' }, kind: 'rich' },
  { key: 'dimensions', label: { he: 'מידות', en: 'Dimensions' }, kind: 'dimensions' },
  { key: 'materials', label: { he: 'חומרים ובד', en: 'Materials & Fabric' }, kind: 'rich' },
  { key: 'care', label: { he: 'הוראות תחזוקה', en: 'Care Instructions' }, kind: 'rich' },
  { key: 'delivery', label: { he: 'משלוח והרכבה', en: 'Delivery & Installation' }, kind: 'rich' },
  { key: 'warranty', label: { he: 'אחריות', en: 'Warranty' }, kind: 'rich' },
  { key: 'additional', label: { he: 'מידע נוסף', en: 'Additional Information' }, kind: 'rich' },
];

const TAB_MAP = new Map(PRODUCT_INFO_TABS.map((t) => [t.key, t]));

export function getInfoTabDef(key: string): ProductInfoTabDef | undefined {
  return TAB_MAP.get(key);
}

/** Is this a known dimensions-style tab (offers the built-in diagram)? */
export function isDimensionsKind(key: string): boolean {
  return getInfoTabDef(key)?.kind === 'dimensions';
}

/** The one tab shape used everywhere (editor draft, template jsonb, save input). */
export interface ProductInfoTab {
  key: string;
  title: LocalizedText;
  body: LocalizedText;
  bullets: LocalizedText[];
  image: string; // storage path; '' = none
  showDimensions: boolean; // built-in SVG diagram (dimensions kind)
  enabled: boolean; // is_visible on the storefront
}

const blank: LocalizedText = { he: '', en: '' };

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...blank };
}

function asLocalizedList(v: unknown): LocalizedText[] {
  return Array.isArray(v) ? v.map(asLocalized) : [];
}

/** A fresh tab of a given kind, pre-filled with the registry's default label. */
export function newInfoTab(key: string): ProductInfoTab {
  const def = getInfoTabDef(key);
  return {
    key,
    title: def ? { ...def.label } : { ...blank },
    body: { ...blank },
    bullets: [],
    image: '',
    showDimensions: false,
    enabled: true,
  };
}

/** Coerce an arbitrary value (DB row / jsonb / client payload) to a ProductInfoTab. */
export function normalizeInfoTab(v: unknown): ProductInfoTab {
  const o = (v ?? {}) as Record<string, any>;
  const key = typeof o.key === 'string' ? o.key : 'additional';
  return {
    key,
    title: asLocalized(o.title),
    body: asLocalized(o.body),
    bullets: asLocalizedList(o.bullets),
    image: typeof o.image === 'string' ? o.image : '',
    showDimensions: !!o.showDimensions,
    enabled: o.enabled !== false,
  };
}

export function normalizeInfoTabs(v: unknown): ProductInfoTab[] {
  return Array.isArray(v) ? v.map(normalizeInfoTab) : [];
}
