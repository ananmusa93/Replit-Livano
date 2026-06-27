import 'server-only';
import sharp from 'sharp';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { RENDITIONS, renditionKey, type RenditionVariant } from '@/lib/media/renditions';
import type { MediaAsset } from '@/lib/supabase/types';

/**
 * Phase 1 — physical rendition generator (enterprise image pipeline).
 *
 * Given an asset + its original bytes, produce the variant ladder (RENDITIONS)
 * as WebP, store each under the deterministic `renditionKey()` path, and record
 * it in `media_renditions` (migration 0006). Driven entirely by the shared
 * contract in `lib/media/renditions.ts`, so the variants the generator WRITES and
 * the ones `resolveImage()` will READ can never drift.
 *
 * Design notes:
 *  - SYNCHRONOUS today (called from the upload write seam). Isolated here so a
 *    later phase can move it to a queue / Edge Function without changing callers.
 *  - BEST-EFFORT: a failed variant logs and is skipped; the upload never fails
 *    because of rendition generation (the resolver falls back to the original).
 *  - IDEMPOTENT: storage upload uses `upsert`, and the DB write upserts on
 *    (asset_id, variant) — safe to re-run, which is exactly what the backfill needs.
 *  - Server-only (imports the service-role client + the native `sharp` binary).
 *    Import it dynamically from the upload path so `sharp` never loads into the
 *    list/delete/update route bundles.
 */

const BUCKET = 'media';
const WEBP_QUALITY = 82;

/** The minimal asset shape the generator needs (a full MediaAsset satisfies it). */
export type RenditionSource = Pick<MediaAsset, 'id' | 'bucket' | 'storagePath' | 'kind' | 'mimeType'>;

/** True for raster images we can resize; skips vector/animated/non-image assets. */
function isRasterImage(asset: RenditionSource): boolean {
  if (asset.kind !== 'image') return false;
  const mime = asset.mimeType ?? '';
  return mime.startsWith('image/') && !/svg\+xml|gif/i.test(mime);
}

interface RenditionRow {
  asset_id: string;
  variant: RenditionVariant;
  bucket: string;
  storage_path: string;
  mime_type: string;
  width: number;
  height: number;
  size_bytes: number;
}

/**
 * Generate + persist all renditions for one asset. Returns how many variants were
 * written (for logging / backfill reporting). Never throws.
 */
export async function generateRenditions(asset: RenditionSource, bytes: ArrayBuffer): Promise<number> {
  if (!isRasterImage(asset) || !asset.storagePath) return 0;

  const admin = getSupabaseAdmin();
  const bucket = asset.bucket ?? BUCKET;
  const input = Buffer.from(bytes);
  const rows: RenditionRow[] = [];

  for (const variant of Object.keys(RENDITIONS) as RenditionVariant[]) {
    const spec = RENDITIONS[variant];
    try {
      // .rotate() with no args bakes in EXIF orientation (phone photos);
      // failOn:'none' keeps a slightly-malformed source from aborting the batch.
      const pipeline = sharp(input, { failOn: 'none' }).rotate();
      if (spec.fit === 'cover') {
        // Square crop toward the most salient region — good for thumbnails.
        pipeline.resize(spec.width, spec.width, { fit: 'cover', position: 'attention' });
      } else {
        // Cap width, preserve aspect, never upscale a smaller master.
        pipeline.resize({ width: spec.width, withoutEnlargement: true });
      }

      const out = await pipeline.webp({ quality: WEBP_QUALITY }).toBuffer({ resolveWithObject: true });
      const key = renditionKey(asset.storagePath, variant, 'webp');

      const { error: upErr } = await admin.storage
        .from(bucket)
        .upload(key, out.data, { contentType: 'image/webp', upsert: true });
      if (upErr) {
        console.error(`[renditions] storage upload failed (${variant}, asset ${asset.id}): ${upErr.message}`);
        continue;
      }

      rows.push({
        asset_id: asset.id,
        variant,
        bucket,
        storage_path: key,
        mime_type: 'image/webp',
        width: out.info.width,
        height: out.info.height,
        size_bytes: out.info.size,
      });
    } catch (err) {
      console.error(`[renditions] generate failed (${variant}, asset ${asset.id}):`, err);
    }
  }

  if (rows.length) {
    const { error } = await admin
      .from('media_renditions')
      .upsert(rows, { onConflict: 'asset_id,variant' });
    if (error) console.error(`[renditions] media_renditions upsert failed (asset ${asset.id}): ${error.message}`);
  }

  return rows.length;
}

export interface BackfillResult {
  scanned: number;
  processed: number;
  skipped: number;
  failed: number;
  nextOffset: number;
  done: boolean;
}

/**
 * Generate renditions for EXISTING assets (one paginated page per call). Lets the
 * admin retro-fit the whole library after Phase 1 ships, so serving can be turned
 * on without broken (404) images. The caller loops, passing `nextOffset` until
 * `done`. Idempotent: assets that already have the full variant set are skipped
 * (pass `force` to regenerate). Best-effort per asset — one failure never aborts
 * the page. Server-only (downloads originals via the service-role client).
 */
export async function backfillRenditions(
  opts: { offset?: number; limit?: number; force?: boolean } = {},
): Promise<BackfillResult> {
  const admin = getSupabaseAdmin();
  const offset = Math.max(0, opts.offset ?? 0);
  const limit = Math.min(25, Math.max(1, opts.limit ?? 8));
  const force = !!opts.force;
  const expected = Object.keys(RENDITIONS).length;

  // One page of image assets (oldest first → stable offset paging).
  const { data: assets, error } = await admin
    .from('media_assets')
    .select('id, bucket, storage_path, kind, mime_type')
    .eq('is_deleted', false)
    .eq('kind', 'image')
    .order('created_at', { ascending: true })
    .range(offset, offset + limit - 1);

  if (error || !assets || assets.length === 0) {
    return { scanned: 0, processed: 0, skipped: 0, failed: 0, nextOffset: offset, done: true };
  }

  // Which of these already have renditions (one query for the whole page).
  const counts = new Map<string, number>();
  if (!force) {
    const ids = assets.map((a) => a.id as string);
    const { data: rends } = await admin.from('media_renditions').select('asset_id').in('asset_id', ids);
    for (const r of rends ?? []) counts.set(r.asset_id, (counts.get(r.asset_id) ?? 0) + 1);
  }

  let processed = 0;
  let skipped = 0;
  let failed = 0;

  for (const row of assets) {
    const source: RenditionSource = {
      id: row.id as string,
      bucket: (row.bucket as string) ?? BUCKET,
      storagePath: row.storage_path as string,
      kind: (row.kind as RenditionSource['kind']) ?? 'image',
      mimeType: (row.mime_type as string | null) ?? null,
    };

    if (!isRasterImage(source)) {
      skipped++;
      continue;
    }
    if (!force && (counts.get(source.id) ?? 0) >= expected) {
      skipped++;
      continue;
    }

    try {
      const { data: blob, error: dlErr } = await admin.storage
        .from(source.bucket ?? BUCKET)
        .download(source.storagePath);
      if (dlErr || !blob) {
        failed++;
        continue;
      }
      const n = await generateRenditions(source, await blob.arrayBuffer());
      if (n > 0) processed++;
      else failed++;
    } catch (err) {
      console.error(`[renditions] backfill failed for asset ${source.id}:`, err);
      failed++;
    }
  }

  return {
    scanned: assets.length,
    processed,
    skipped,
    failed,
    nextOffset: offset + assets.length,
    done: assets.length < limit,
  };
}
