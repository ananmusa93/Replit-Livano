/**
 * Client-side image compression/resize, applied BEFORE upload.
 *
 * Why: the pipeline stores what it receives, so an 8 MB phone photo would be
 * uploaded in full and become the "master" every later rendition derives from.
 * We cap it to a high-quality WEB MASTER (≤ MASTER_MAX_DIM, WebP) — small enough
 * to upload fast and to keep the rendition source light, large enough to serve
 * the biggest web variant and PDP zoom (matches next.config deviceSizes ceiling).
 *
 * Safe by construction: skips vector/animated/non-raster formats, never returns a
 * file LARGER than the input, and falls back to the original file on any error —
 * so a browser without canvas/WebP support still uploads successfully.
 *
 * Browser-only (uses canvas / createImageBitmap); call from client components.
 */

/** Longest-edge cap for the stored master. Mirrors next.config.mjs deviceSizes top (2560). */
export const MASTER_MAX_DIM = 2560;
/** WebP quality for the master (0–1). High enough for premium product photography. */
export const MASTER_QUALITY = 0.85;

/** Formats we leave untouched (vector / animated / unknown). */
function isCompressible(type: string): boolean {
  return type.startsWith('image/') && !/svg\+xml|gif/i.test(type);
}

function fitWithin(w: number, h: number, max: number): { width: number; height: number } {
  if (w <= max && h <= max) return { width: w, height: h };
  const scale = max / Math.max(w, h);
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

async function decode(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  // Prefer createImageBitmap (off-thread decode); fall back to <img> for older browsers.
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return { source: bitmap, width: bitmap.width, height: bitmap.height, cleanup: () => bitmap.close() };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('decode failed'));
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));
}

/**
 * Return a compressed WebP master for `file`, or the original file unchanged when
 * compression doesn't apply or wouldn't help. Output filename gets a `.webp` ext.
 */
export interface CompressResult {
  file: File;
  /** Output dimensions when this call produced a resized image; null when the
   *  original was returned unchanged (caller should read dims itself in that case). */
  width: number | null;
  height: number | null;
}

export async function compressImage(
  file: File,
  opts: { maxDim?: number; quality?: number } = {},
): Promise<CompressResult> {
  const original: CompressResult = { file, width: null, height: null };
  if (typeof document === 'undefined' || !isCompressible(file.type)) return original;

  const maxDim = opts.maxDim ?? MASTER_MAX_DIM;
  const quality = opts.quality ?? MASTER_QUALITY;

  try {
    const { source, width, height, cleanup } = await decode(file);
    try {
      const target = fitWithin(width, height, maxDim);
      const canvas = document.createElement('canvas');
      canvas.width = target.width;
      canvas.height = target.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return original;
      ctx.drawImage(source, 0, 0, target.width, target.height);

      const blob = await canvasToBlob(canvas, 'image/webp', quality);
      // Bail if the browser couldn't encode WebP, or the result isn't smaller.
      if (!blob || blob.size >= file.size) return original;

      const name = file.name.replace(/\.[^.]+$/, '') + '.webp';
      const out = new File([blob], name, { type: 'image/webp', lastModified: file.lastModified });
      // dims are known from `target` — saves the caller a second full decode.
      return { file: out, width: target.width, height: target.height };
    } finally {
      cleanup();
    }
  } catch {
    return original; // never block an upload on compression
  }
}
