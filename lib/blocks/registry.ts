import type { Block, BlockDef, BlockType } from './types';

/**
 * Block registry — the single source of truth for which blocks exist (Phase A: the
 * 11 current home sections, in their default order). PURE METADATA (no React
 * components) so it's safe in both the server renderer and the client builder bundle.
 *
 * The storefront render map lives in components/blocks/block-renderer.tsx; the admin
 * editor map ships with the builder (Phase B). Adding a future block = one entry here
 * + a renderer + an editor — nothing else changes (the "Add block" menu, the renderer
 * dispatch, and the editor dispatch are all generated from this list).
 */
/** Reference blocks are "configured" unless a manual selection is left empty. */
function refValidate(s: Record<string, unknown>): string[] {
  if (s.source === 'manual' && !(Array.isArray(s.ids) && s.ids.length)) return ['No items selected'];
  return [];
}

const HERO_PRESETS = [
  { key: 'standard', label: 'Standard', settings: { height: 'standard', overlay: 'medium', animation: 'fade' } },
  { key: 'minimal', label: 'Minimal', settings: { height: 'standard', overlay: 'none', animation: 'none' } },
  { key: 'bold', label: 'Bold', settings: { height: 'full', overlay: 'strong', animation: 'fade' } },
];

export const BLOCK_DEFS: BlockDef[] = [
  { type: 'hero', label: 'Hero Banner', family: 'content', singleton: true, editor: 'page', description: 'Full-width hero carousel.', presets: HERO_PRESETS, defaultSettings: { height: 'standard', overlay: 'medium', animation: 'fade', deviceVisibility: 'all' } },
  { type: 'announcement-bar', label: 'Announcement Bar', family: 'content', singleton: true, editor: 'drawer', description: 'Scrolling announcement marquee.', defaultSettings: { deviceVisibility: 'all' } },
  { type: 'community-ugc', label: 'Community Gallery', family: 'reference', editor: 'drawer', description: 'Customer photos (UGC).', defaultSettings: { source: 'auto', limit: 6, layout: 'grid', deviceVisibility: 'all' }, validate: refValidate },
  { type: 'instagram-feed', label: 'Instagram Gallery', family: 'reference', editor: 'drawer', description: 'Instagram post grid.', defaultSettings: { source: 'auto', limit: 9, layout: 'grid', deviceVisibility: 'all' }, validate: refValidate },
  { type: 'category-grid', label: 'Featured Categories', family: 'reference', editor: 'drawer', description: 'Browsable category grid.', defaultSettings: { source: 'auto', layout: 'grid', deviceVisibility: 'all' }, validate: refValidate },
  { type: 'best-sellers', label: 'Best Sellers', family: 'reference', editor: 'drawer', description: 'Best-selling products.', defaultSettings: { source: 'auto', limit: 8, layout: 'grid', deviceVisibility: 'all' }, validate: refValidate },
  { type: 'shop-by-look', label: 'Shop by Look', family: 'content', singleton: true, editor: 'page', description: 'Shoppable lifestyle image with hotspots.', defaultSettings: { deviceVisibility: 'all' } },
  { type: 'collection-showcase', label: 'Featured Collections', family: 'reference', editor: 'drawer', description: 'Curated collection showcase.', defaultSettings: { source: 'auto', limit: 5, layout: 'grid', deviceVisibility: 'all' }, validate: refValidate },
  { type: 'brand-story', label: 'Brand Story', family: 'content', singleton: true, editor: 'drawer', description: 'Brand narrative band.', defaultSettings: { deviceVisibility: 'all' } },
  { type: 'testimonials', label: 'Testimonials', family: 'reference', editor: 'drawer', description: 'Customer testimonials.', defaultSettings: { source: 'auto', layout: 'grid', deviceVisibility: 'all' }, validate: refValidate },
  { type: 'blog-preview', label: 'Blog Highlights', family: 'reference', editor: 'drawer', description: 'Latest blog posts.', defaultSettings: { source: 'auto', limit: 3, layout: 'grid', deviceVisibility: 'all' }, validate: refValidate },
];

const BY_TYPE = new Map<string, BlockDef>(BLOCK_DEFS.map((d) => [d.type, d]));

export function getBlockDef(type: string): BlockDef | undefined {
  return BY_TYPE.get(type);
}

export function isBlockType(x: unknown): x is BlockType {
  return typeof x === 'string' && BY_TYPE.has(x);
}

/** The default home composition (current order, all enabled) — the zero-config fallback. */
export const DEFAULT_HOME_BLOCKS: Block[] = BLOCK_DEFS.map((d) => ({
  id: d.type,
  type: d.type,
  enabled: true,
  settings: { ...d.defaultSettings },
}));

/** Coerce a raw `content.blocks` jsonb value into a clean Block[] (drops unknown types). */
export function coerceBlocks(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  const out: Block[] = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    if (!isBlockType(o.type)) continue;
    out.push({
      id: typeof o.id === 'string' && o.id ? o.id : o.type,
      type: o.type,
      enabled: o.enabled !== false, // default to visible
      settings: o.settings && typeof o.settings === 'object' ? (o.settings as Record<string, unknown>) : {},
    });
  }
  return out;
}

/** Convert the legacy `content.sections` [{key,visible,position}] registry into Block[]. */
export function blocksFromSections(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return [];
  return (raw as Record<string, unknown>[])
    .filter((s) => s && typeof s === 'object' && isBlockType(s.key))
    .sort((a, b) => (Number(a.position) || 0) - (Number(b.position) || 0))
    .map((s) => ({
      id: s.key as string,
      type: s.key as BlockType,
      enabled: s.visible !== false,
      settings: {},
    }));
}
