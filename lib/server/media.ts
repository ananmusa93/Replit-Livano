import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import type { LocalizedText } from '@/lib/utils';
import type { MediaAsset, MediaKind } from '@/lib/supabase/types';

/**
 * Media Library service — the SINGLE server-side seam for media WRITES.
 *
 * Architecture (phase1.md media decisions + 0006 contract):
 *  - Storage: one public `media` bucket. We store ONE original per asset; Next.js
 *    optimizes at delivery. No provider-specific logic leaks past this file.
 *  - All writes use the service-role admin client (RLS bypass) — never the browser.
 *    `profiles.role` capability gating happens in the API route / server action
 *    that calls these functions (see lib/auth/api.ts).
 *  - `media_assets.storage_path` is the join key AND the value entities store.
 *  - The CMS OWNS `media_usages`: editors call {@link syncEntityUsages} on every
 *    save to reconcile the "where used" registry. Usages are ADVISORY (external
 *    URLs / unregistered paths are skipped, deletes warn rather than block).
 */

const BUCKET = 'media';

type Row = Record<string, any>;

function mapAsset(r: Row): MediaAsset {
  return {
    id: r.id,
    bucket: r.bucket ?? BUCKET,
    storagePath: r.storage_path,
    externalUrl: r.external_url ?? null,
    filename: r.filename ?? null,
    alt: r.alt ?? null,
    title: r.title ?? null,
    caption: r.caption ?? null,
    mimeType: r.mime_type ?? null,
    kind: (r.kind ?? 'image') as MediaKind,
    sizeBytes: r.size_bytes ?? null,
    width: r.width ?? null,
    height: r.height ?? null,
    focalX: r.focal_x ?? null,
    focalY: r.focal_y ?? null,
    folderId: r.folder_id ?? null,
    tags: r.tags ?? [],
    isDeleted: r.is_deleted ?? false,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function kindFromMime(mime: string): MediaKind {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime === 'application/pdf' || mime.startsWith('text/')) return 'document';
  return 'other';
}

/** A bucket path we can register/track (skips absolute, blob: and data: URLs). */
function isBucketPath(p: string | null | undefined): p is string {
  return !!p && !/^(https?|blob|data):/i.test(p);
}

/** A safe, collision-free storage key: `uploads/<uuid>-<sanitized-name>`. */
function buildStorageKey(filename: string): string {
  const dot = filename.lastIndexOf('.');
  const ext = dot >= 0 ? filename.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') : '';
  const stem = (dot >= 0 ? filename.slice(0, dot) : filename)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'file';
  const id = globalThis.crypto.randomUUID();
  return `uploads/${id}-${stem}${ext ? `.${ext}` : ''}`;
}

/* ── Reads ──────────────────────────────────────────────────────────────── */

export interface ListAssetsParams {
  q?: string;
  folderId?: string | null;
  kind?: MediaKind | null;
  page?: number;
  limit?: number;
}

/** List non-deleted assets (newest first), filterable by folder / kind / filename. */
export async function listAssets(
  params: ListAssetsParams = {},
): Promise<{ assets: MediaAsset[]; total: number }> {
  const { q = '', folderId = null, kind = null, page = 1, limit = 40 } = params;
  const admin = getSupabaseAdmin();
  const search = q.trim();

  // Shared filter set, applied to BOTH the count and the data query so they agree.
  const applyFilters = <T extends { eq: any; ilike: any }>(query: T): T => {
    let qy = query.eq('is_deleted', false);
    if (folderId) qy = qy.eq('folder_id', folderId);
    if (kind) qy = qy.eq('kind', kind);
    if (search) qy = qy.ilike('filename', `%${search}%`);
    return qy;
  };

  // 1) Count first (head:true → no rows) so we can clamp the page to the available
  //    range. An over-range .range() request returns HTTP 416, which supabase-js
  //    reports as an error — without this clamp a non-empty library would render as
  //    "0 assets" (e.g. a stale ?page=N after deleting the last page).
  const { count, error: countError } = await applyFilters(
    admin.from('media_assets').select('id', { count: 'exact', head: true }),
  );
  if (countError) {
    console.error('[media] listAssets count failed:', countError);
    return { assets: [], total: 0 };
  }
  const total = count ?? 0;
  if (total === 0) return { assets: [], total: 0 };

  const maxPage = Math.max(1, Math.ceil(total / limit));
  const clampedPage = Math.min(Math.max(1, Math.floor(page)), maxPage);
  const offset = (clampedPage - 1) * limit;

  const { data, error } = await applyFilters(
    admin.from('media_assets').select('*').order('created_at', { ascending: false }),
  ).range(offset, offset + limit - 1);

  if (error || !data) {
    console.error('[media] listAssets fetch failed:', error);
    return { assets: [], total };
  }
  return { assets: data.map(mapAsset), total };
}

/** How many places reference this asset (for the delete warning). */
export async function getUsageCount(assetId: string): Promise<number> {
  const admin = getSupabaseAdmin();
  const { count } = await admin
    .from('media_usages')
    .select('id', { count: 'exact', head: true })
    .eq('asset_id', assetId);
  return count ?? 0;
}

/* ── Writes ─────────────────────────────────────────────────────────────── */

export interface UploadAssetInput {
  bytes: ArrayBuffer;
  filename: string;
  mimeType: string;
  sizeBytes?: number | null;
  width?: number | null;
  height?: number | null;
  alt?: LocalizedText | null;
  folderId?: string | null;
  uploadedBy?: string | null;
}

/** Upload an original to the `media` bucket + register it in `media_assets`. */
export async function uploadAsset(input: UploadAssetInput): Promise<MediaAsset> {
  const admin = getSupabaseAdmin();
  const mime = input.mimeType || 'application/octet-stream';
  const storageKey = buildStorageKey(input.filename);

  const { error: upErr } = await admin.storage.from(BUCKET).upload(storageKey, input.bytes, {
    contentType: mime,
    upsert: false,
  });
  if (upErr) throw new Error(`Storage upload failed: ${upErr.message}`);

  const { data, error } = await admin
    .from('media_assets')
    .insert({
      provider: 'supabase',
      bucket: BUCKET,
      storage_path: storageKey,
      filename: input.filename,
      mime_type: mime,
      kind: kindFromMime(mime),
      size_bytes: input.sizeBytes ?? null,
      width: input.width ?? null,
      height: input.height ?? null,
      // `alt` is jsonb NOT NULL (default '{}') holding bilingual {he,en}. An
      // upload rarely supplies alt text, so default to an empty multilingual
      // object — passing an explicit null overrides the column default and trips
      // the NOT-NULL constraint ("null value in column alt ...").
      alt: input.alt ?? { he: '', en: '' },
      folder_id: input.folderId ?? null,
      uploaded_by: input.uploadedBy ?? null,
    })
    .select('*')
    .single();

  if (error || !data) {
    // Roll back the orphaned storage object so the bucket never drifts from the registry.
    await admin.storage.from(BUCKET).remove([storageKey]).catch(() => {});
    throw new Error(`Asset registration failed: ${error?.message ?? 'unknown'}`);
  }

  const asset = mapAsset(data);

  // Phase 1: generate physical renditions (thumb/sm/md/lg WebP) from the original.
  // Best-effort — a failure here must NEVER fail the upload (the resolver falls back
  // to the original). Dynamically imported so the native `sharp` binary only loads on
  // the upload path, not in the list/delete/update route bundles.
  try {
    const { generateRenditions } = await import('@/lib/server/renditions-generate');
    await generateRenditions(asset, input.bytes);
  } catch (err) {
    console.error('[media] rendition generation failed (upload still succeeded):', err);
  }

  return asset;
}

export interface UpdateAssetPatch {
  alt?: LocalizedText | null;
  title?: LocalizedText | null;
  caption?: LocalizedText | null;
  folderId?: string | null;
  tags?: string[];
}

/** Update an asset's metadata (alt/title/caption/folder/tags). */
export async function updateAsset(id: string, patch: UpdateAssetPatch): Promise<MediaAsset> {
  const admin = getSupabaseAdmin();
  const row: Row = {};
  // alt/title/caption are jsonb NOT NULL DEFAULT '{}' — an explicit null trips the
  // NOT-NULL constraint (same trap uploadAsset guards). Coalesce to an empty pair.
  if ('alt' in patch) row.alt = patch.alt ?? { he: '', en: '' };
  if ('title' in patch) row.title = patch.title ?? { he: '', en: '' };
  if ('caption' in patch) row.caption = patch.caption ?? { he: '', en: '' };
  if ('folderId' in patch) row.folder_id = patch.folderId;
  if ('tags' in patch) row.tags = patch.tags;

  const { data, error } = await admin
    .from('media_assets')
    .update(row)
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throw new Error(`Asset update failed: ${error?.message ?? 'unknown'}`);
  return mapAsset(data);
}

/**
 * Delete an asset. SOFT by default (trash — keeps the file, flips `is_deleted`),
 * which honors the 0006 "prefer trash over hard block" rule. `hard: true` removes
 * the storage object + registry row (use only after the usage warning is cleared).
 * Returns the current usage count either way so the UI can warn.
 */
export async function deleteAsset(
  id: string,
  opts: { hard?: boolean; deletedBy?: string | null } = {},
): Promise<{ ok: boolean; usageCount: number }> {
  const admin = getSupabaseAdmin();
  const usageCount = await getUsageCount(id);

  // NOTE: PostgREST does NOT set `error` when an UPDATE/DELETE matches zero rows,
  // so a stale / already-deleted id would otherwise report ok:true. We `.select`
  // the affected rows and treat "0 rows changed" as a failure (the asset is gone),
  // so the UI shows an honest result instead of a false "moved to trash".
  if (opts.hard) {
    const { data: asset } = await admin
      .from('media_assets')
      .select('storage_path, bucket')
      .eq('id', id)
      .single();
    if (asset?.storage_path) {
      await admin.storage.from(asset.bucket ?? BUCKET).remove([asset.storage_path]).catch(() => {});
    }
    const { data, error } = await admin.from('media_assets').delete().eq('id', id).select('id');
    return { ok: !error && (data?.length ?? 0) > 0, usageCount };
  }

  const { data, error } = await admin
    .from('media_assets')
    .update({ is_deleted: true, deleted_at: new Date().toISOString(), deleted_by: opts.deletedBy ?? null })
    .eq('id', id)
    .select('id');
  return { ok: !error && (data?.length ?? 0) > 0, usageCount };
}

/* ── Usage registry (the CMS-owned "where used" index) ──────────────────── */

export interface UsageField {
  /** The logical field name, e.g. 'image_path' | 'gallery' | 'seo.ogImage'. */
  field: string;
  /** The path(s) currently referenced by that field (order = position). */
  paths: string[];
}

/**
 * Reconcile `media_usages` for one entity's image fields after a save.
 *
 * For each listed field we DELETE the existing usage rows and re-INSERT the
 * current set (resolving each bucket path → its media_assets id). External URLs
 * and unregistered paths are skipped (advisory). Best-effort: a registry hiccup
 * NEVER fails the entity save (the registry is an index, not the source of truth).
 *
 * Call this from every editor on save with the fields it owns, e.g.:
 *   syncEntityUsages('products', id, [
 *     { field: 'image_path', paths: [coverPath] },
 *     { field: 'gallery', paths: galleryPaths },
 *   ])
 */
export async function syncEntityUsages(
  entityTable: string,
  entityId: string,
  fields: UsageField[],
): Promise<void> {
  try {
    const admin = getSupabaseAdmin();
    const fieldKeys = Array.from(new Set(fields.map((f) => f.field)));
    if (fieldKeys.length === 0) return;

    const allPaths = Array.from(
      new Set(fields.flatMap((f) => f.paths).filter(isBucketPath)),
    );

    // Resolve paths → asset ids (only registered bucket paths get tracked).
    const pathToId = new Map<string, string>();
    if (allPaths.length) {
      const { data } = await admin
        .from('media_assets')
        .select('id, storage_path')
        .in('storage_path', allPaths);
      for (const r of data ?? []) pathToId.set(r.storage_path, r.id);
    }

    const desired = fields.flatMap((f) =>
      f.paths
        .map((p, i) => {
          const assetId = pathToId.get(p);
          return assetId
            ? { asset_id: assetId, entity_table: entityTable, entity_id: entityId, field: f.field, position: i }
            : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    );

    // Clear the old links for exactly these fields, then write the new set.
    await admin
      .from('media_usages')
      .delete()
      .eq('entity_table', entityTable)
      .eq('entity_id', entityId)
      .in('field', fieldKeys);

    if (desired.length) {
      await admin
        .from('media_usages')
        .upsert(desired, { onConflict: 'asset_id,entity_table,entity_id,field' });
    }
  } catch (err) {
    console.error(`[media] usage sync failed for ${entityTable}:${entityId}`, err);
  }
}
