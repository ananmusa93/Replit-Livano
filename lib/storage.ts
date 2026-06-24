/**
 * Storage seam — the ONLY place that resolves image URLs.
 * Swap the provider here without touching components (ARCHITECTURE.md §5).
 *
 * - Absolute URLs (http/https) are returned as-is (seed/Unsplash placeholders).
 * - Bare storage paths are resolved against the Supabase Storage public base.
 *   (Phase 1 uses public read for simplicity; signed URLs come with the admin phase.)
 */
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const BUCKET = 'product-images';

export function imageUrl(pathOrUrl: string | null | undefined): string {
  if (!pathOrUrl) return '';
  // Pass through absolute, blob: (client previews) and data: URLs unchanged.
  if (/^(https?|blob|data):/i.test(pathOrUrl)) return pathOrUrl;
  if (!SUPABASE_URL) return pathOrUrl;
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${pathOrUrl.replace(/^\/+/, '')}`;
}
