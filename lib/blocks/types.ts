/**
 * Homepage / landing BLOCK model (Slice 7 — Homepage Builder).
 *
 * A page's composition is an ordered list of Blocks stored in `pages.content.blocks`
 * (jsonb). Phase A activates the registry-driven RENDER path with zero visual change;
 * the admin builder (Phase B) edits this same array. Two families:
 *  - content blocks own their content in `settings`;
 *  - reference blocks store a selection/query, resolved against live data at render.
 *
 * The Home page is the singleton `pages` row kind='home'; landing pages will be many
 * kind='landing' rows sharing this exact model + renderer (no redesign).
 */

export type BlockFamily = 'content' | 'reference';

/** Phase A block types = the 11 current home sections (keys match migration 0004's content.sections). */
export type BlockType =
  | 'hero'
  | 'announcement-bar'
  | 'community-ugc'
  | 'instagram-feed'
  | 'category-grid'
  | 'best-sellers'
  | 'shop-by-look'
  | 'collection-showcase'
  | 'brand-story'
  | 'testimonials'
  | 'blog-preview';

export interface Block {
  /** Stable id — React key, drag-drop handle, duplicate target. */
  id: string;
  type: BlockType;
  /** Show / hide on the page. */
  enabled: boolean;
  /** Per-type content (content blocks) or selection+query (reference blocks). */
  settings: Record<string, unknown>;
}

export interface BlockDef {
  type: BlockType;
  /** English admin label. */
  label: string;
  family: BlockFamily;
  description: string;
  /** Only one allowed per page (Hero, Announcement, Brand Story, Shop-by-Look). */
  singleton?: boolean;
  /** Seeded into a freshly added block. */
  defaultSettings: Record<string, unknown>;
}
