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
 * kind='landing' rows sharing this exact model + renderer (no redesign). The engine is
 * page-agnostic — the "Visual Builder".
 */

import type { LocalizedText } from '@/lib/utils';

export type BlockFamily = 'content' | 'reference';

/** Where a block opens for editing — simple blocks in a drawer, complex ones full-page. */
export type EditorSurface = 'drawer' | 'page';

export type DeviceVisibility = 'all' | 'desktop' | 'mobile';

/** A named template for a block type (e.g. Hero → Luxury / Minimal / Bold). */
export interface BlockPreset {
  key: string;
  label: string;
  /** Settings merged into a freshly added block of this preset. */
  settings: Record<string, unknown>;
}

/**
 * Common settings every block understands. Stored inside `Block.settings` (which stays a
 * loose Record for per-type extension). `heading`/`subheading` override the section's
 * default copy; `deviceVisibility` + `schedule` are honored by the renderer.
 */
export interface CommonBlockSettings {
  heading?: LocalizedText;
  subheading?: LocalizedText;
  deviceVisibility?: DeviceVisibility;
  padding?: 'none' | 'standard' | 'large';
  schedule?: { from?: string; until?: string };
}

/** Reference-block (catalog/CMS-backed) settings: a selection + query, resolved at render. */
export interface ReferenceBlockSettings extends CommonBlockSettings {
  source?: 'auto' | 'manual';
  ids?: string[];
  limit?: number;
  layout?: 'grid' | 'carousel';
}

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
  /** Editing surface: simple blocks open in a drawer, complex ones (Hero) full-page. */
  editor: EditorSurface;
  /** Optional templates shown when adding the block. */
  presets?: BlockPreset[];
  /** Seeded into a freshly added block. */
  defaultSettings: Record<string, unknown>;
  /**
   * Pure completeness check → list of human issues (empty = "Configured", any = "Needs
   * attention"). Dependency / missing-entity checks layer on server-side later.
   */
  validate?: (settings: Record<string, unknown>) => string[];
}
