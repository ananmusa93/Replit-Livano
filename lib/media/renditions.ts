import { imageUrl } from '@/lib/storage';

/**
 * Rendition contract + resolver — the SINGLE place that decides which physical
 * image file a given UI surface should load. This is the foundation of the
 * enterprise image pipeline (Reference Doc/phase1.md): every content image flows
 * through {@link resolveImage} (via `StoreImage`), so the day we generate physical
 * renditions we flip ONE function and the whole site upgrades — no call-site or
 * schema changes (the `media_renditions` table from migration 0006 already holds
 * the right shape).
 *
 * PHASING (each step additive, no redesign):
 *   • Phase 0 (now): the contract + resolver exist; resolveImage returns the
 *     ORIGINAL (through next/image) plus a context-appropriate `sizes`. Renditions
 *     are NOT generated yet, so we never point at a file that doesn't exist.
 *   • Phase 1: a sharp pipeline writes physical variants to `renditions/<…>` and
 *     `media_renditions`. Flip RENDITIONS_ENABLED (and per-asset availability) and
 *     resolveImage starts returning the deterministic rendition URL per context.
 *   • Phase 2+: AVIF, LQIP/blur, focal-point crops, srcset across variants.
 */

/** The physical variant ladder we generate per asset (Phase 1). */
export type RenditionVariant = 'thumb' | 'sm' | 'md' | 'lg';

export interface RenditionSpec {
  /** Target width in px (height derived to preserve aspect). */
  width: number;
  /** 'cover' = crop to a square-ish box (thumbs); 'inside' = fit within width. */
  fit: 'cover' | 'inside';
}

/** Single source of truth for the variant dimensions the generator will produce. */
export const RENDITIONS: Record<RenditionVariant, RenditionSpec> = {
  thumb: { width: 256, fit: 'cover' },
  sm: { width: 480, fit: 'inside' },
  md: { width: 960, fit: 'inside' },
  lg: { width: 1600, fit: 'inside' },
};

/** Output formats per variant, best-first (Phase 1 ships webp; Phase 2 adds avif). */
export const RENDITION_FORMATS = ['webp'] as const;
export type RenditionFormat = (typeof RENDITION_FORMATS)[number] | 'avif';

/**
 * Where an image is used → which variant to serve + the responsive `sizes` hint.
 * Adding a surface is one entry here; the `sizes` values mirror what the call
 * sites pass today so Phase 0 introduces ZERO visual change.
 */
export type MediaContext =
  | 'thumb' // admin media tiles, gallery field, list-row thumbnails
  | 'gridCard' // shop catalog grid card
  | 'card' // smaller product cards (cross-sell, quick-view)
  | 'galleryThumb' // PDP gallery filmstrip
  | 'gallery' // PDP gallery main image
  | 'hero' // full-bleed hero / page banner
  | 'full'; // generic full-width

export interface ContextSpec {
  variant: RenditionVariant;
  sizes: string;
}

export const MEDIA_CONTEXT: Record<MediaContext, ContextSpec> = {
  thumb: { variant: 'thumb', sizes: '160px' },
  gridCard: { variant: 'sm', sizes: '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw' },
  card: { variant: 'sm', sizes: '(max-width: 640px) 50vw, 25vw' },
  galleryThumb: { variant: 'thumb', sizes: '(min-width: 1024px) 10vw, 20vw' },
  gallery: { variant: 'lg', sizes: '(min-width: 1024px) 50vw, 100vw' },
  hero: { variant: 'lg', sizes: '100vw' },
  full: { variant: 'lg', sizes: '100vw' },
};

/**
 * Master switch for the rendition SERVING path. Env-driven so it can be flipped
 * from the host (Vercel → Environment Variables) AFTER the backfill has generated
 * renditions for every existing asset — without a code change. Keep it OFF until
 * then: enabling it before backfill would point at not-yet-generated files.
 * `NEXT_PUBLIC_` so it's inlined for both server and client renders of StoreImage
 * (changing it requires a redeploy, which is the intended "config flip" gate).
 */
export const RENDITIONS_ENABLED = process.env.NEXT_PUBLIC_RENDITIONS_ENABLED === 'true';

/**
 * Deterministic storage key for a rendition, derived purely from the original
 * path (no DB lookup at render time). The original key is
 * `uploads/<uuid>-<name>.<ext>`; renditions live at
 * `renditions/<uuid>-<name>/<variant>.<format>`. The uuid in the stem guarantees
 * uniqueness, so two originals can never collide. Used by the Phase 1 generator
 * (to write) and resolveImage (to read) — one convention, both sides.
 */
export function renditionKey(originalPath: string, variant: RenditionVariant, format: RenditionFormat): string {
  const file = originalPath.replace(/^.*\//, ''); // strip any folder prefix
  const stem = file.replace(/\.[^.]+$/, ''); // strip extension
  return `renditions/${stem}/${variant}.${format}`;
}

export interface ResolvedImage {
  src: string;
  /** Responsive `sizes` for next/image (undefined → caller's own value, if any). */
  sizes?: string;
}

/**
 * THE resolver. Turn a stored path (or absolute URL) + the surface it renders in
 * into the image source + responsive `sizes`. `StoreImage` calls this for every
 * content image.
 *
 * Phase 0 returns the ORIGINAL (next/image still generates a responsive srcset +
 * AVIF/WebP on the fly from it, using `sizes`), so nothing 404s before renditions
 * exist. When RENDITIONS_ENABLED flips, this returns the deterministic rendition
 * URL for the context's variant instead — the ONLY change needed site-wide.
 */
export function resolveImage(path: string | null | undefined, context?: MediaContext): ResolvedImage {
  const sizes = context ? MEDIA_CONTEXT[context].sizes : undefined;

  // PHASE 1 HOOK: when enabled (and the asset has renditions), serve the physical
  // variant for this context, e.g.:
  //   const { variant } = MEDIA_CONTEXT[context];
  //   return { src: imageUrl(renditionKey(path, variant, 'webp')), sizes };
  // Kept behind the flag so Phase 0 never points at a not-yet-generated file.
  if (RENDITIONS_ENABLED && context && path && !/^(https?|blob|data):/i.test(path)) {
    const { variant } = MEDIA_CONTEXT[context];
    return { src: imageUrl(renditionKey(path, variant, 'webp')), sizes };
  }

  return { src: imageUrl(path), sizes };
}
