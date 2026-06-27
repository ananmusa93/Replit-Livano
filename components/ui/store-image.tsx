import Image, { type ImageProps } from 'next/image';
import { resolveImage, type MediaContext } from '@/lib/media/renditions';
import { cn } from '@/lib/utils';

export type StoreImageProps = Omit<ImageProps, 'src'> & {
  /** Raw storage path (resolved via the storage seam) OR an absolute URL (seed/Unsplash/blob/data). */
  path: string | null | undefined;
  /**
   * Where this image is rendered. Drives the responsive `sizes` AND (once the
   * Phase 1 rendition pipeline lands) which physical variant is served — both via
   * the single {@link resolveImage} seam, so adding renditions needs no call-site
   * change. An explicit `sizes` prop still overrides the context default.
   */
  context?: MediaContext;
  /** Extra classes for the empty-state placeholder box (defaults to a neutral sand fill). */
  fallbackClassName?: string;
};

/**
 * StoreImage — the single image primitive for storage-backed images.
 *
 * Always use this for content images instead of next/image directly. It folds three
 * concerns into one place so they can never drift across call sites:
 *
 *  1. Resolution — routes `path` through the storage seam (`lib/storage.ts::imageUrl`):
 *     bare storage paths resolve to the `media` bucket; absolute/blob/data URLs pass through.
 *  2. Empty-safe — next/image THROWS at runtime on an empty `src`. When there is no image
 *     (nullable DB columns: cover_path / image_path / ...) we render a neutral placeholder
 *     instead of crashing the page.
 *  3. Optimization — delegates to next/image: AVIF/WebP per browser, responsive srcset
 *     generated on the fly from the single stored original, lazy by default
 *     (see next.config.mjs + ARCHITECTURE.md §5).
 *
 * Flexible by design: a future Sharp/rendition pipeline or blur placeholders are added HERE
 * once — no call-site or database changes required (Reference Doc/phase1.md).
 */
export function StoreImage({
  path,
  context,
  fill,
  width,
  height,
  className,
  fallbackClassName,
  alt,
  sizes,
  ...rest
}: StoreImageProps) {
  const resolved = resolveImage(path, context);
  const src = resolved.src;
  // Explicit `sizes` wins; otherwise use the context's responsive hint.
  const finalSizes = sizes ?? resolved.sizes;

  // No image → render a neutral placeholder that occupies the same box (fill or fixed),
  // never an empty <Image> (which would throw).
  if (!src) {
    return (
      <div
        aria-hidden
        className={cn('bg-sand-100', fill && 'absolute inset-0 h-full w-full', className, fallbackClassName)}
        style={fill ? undefined : { width, height }}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      width={width}
      height={height}
      sizes={finalSizes}
      className={className}
      {...rest}
    />
  );
}
