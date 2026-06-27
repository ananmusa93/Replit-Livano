import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createCrud, type DbRowDraft } from '@/lib/server/admin/crud-factory';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Collections data layer (Slice 3) — built on {@link createCrud}. Leaner
 * than Categories: a curated display grouping (title/image/banner/SEO/featured),
 * RECORD-ONLY for v1 (no product membership — that's a future migration). Storefront
 * already reads this table; the admin just makes it editable.
 */

const empty: LocalizedText = { he: '', en: '' };

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

function seoObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

function seoOgPaths(seo: Record<string, unknown> | undefined): string[] {
  const og = seo?.ogImage;
  return typeof og === 'string' && og.trim() ? [og.trim()] : [];
}

export interface AdminCollection {
  id: string;
  slug: string;
  title: LocalizedText;
  imagePath: string;
  bannerPath: string;
  position: number;
  isFeatured: boolean;
  seo: Record<string, unknown>;
  noindex: boolean;
  updatedAt: string;
}

export interface SaveCollectionInput {
  id?: string;
  slug: string;
  title: LocalizedText;
  imagePath?: string;
  bannerPath?: string;
  position?: number;
  isFeatured: boolean;
  seo?: Record<string, unknown>;
  noindex?: boolean;
}

function fromRow(r: Record<string, any>): AdminCollection {
  return {
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    title: asLocalized(r.title),
    imagePath: (r.image_path as string | null) ?? '',
    bannerPath: (r.banner_path as string | null) ?? '',
    position: Number(r.position ?? 0),
    isFeatured: !!r.is_featured,
    seo: seoObj(r.seo),
    noindex: !!r.noindex,
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function toRow(input: SaveCollectionInput): DbRowDraft {
  return {
    slug: input.slug.trim(),
    title: input.title, // jsonb NOT NULL (always provided)
    image_path: input.imagePath?.trim() ? input.imagePath.trim() : null,
    banner_path: input.bannerPath?.trim() ? input.bannerPath.trim() : null,
    position: input.position ?? 0,
    is_featured: input.isFeatured,
    seo: input.seo ?? {}, // jsonb NOT NULL DEFAULT '{}'
    noindex: !!input.noindex,
  };
}

const LIST_COLUMNS = 'id, slug, title, image_path, banner_path, position, is_featured, seo, noindex, updated_at';

const crud = createCrud<AdminCollection, SaveCollectionInput>({
  table: 'collections',
  listColumns: LIST_COLUMNS,
  order: { column: 'position', ascending: true },
  searchColumns: ['title->>he', 'title->>en', 'slug'],
  defaultedColumns: ['seo'],
  authorColumns: { created: 'created_by', updated: 'updated_by' },
  fromRow,
  toRow,
  mediaUsages: (input) => [
    { field: 'image_path', paths: input.imagePath?.trim() ? [input.imagePath.trim()] : [] },
    { field: 'banner_path', paths: input.bannerPath?.trim() ? [input.bannerPath.trim()] : [] },
    { field: 'seo.ogImage', paths: seoOgPaths(input.seo) },
  ],
});

export const listCollections = crud.list;
export const getCollection = crud.getById;
export const saveCollection = crud.save;
export const deleteCollection = crud.remove;

function withCopySuffix(title: LocalizedText): LocalizedText {
  return { he: title.he ? `${title.he} (نسخة)` : '', en: `${title.en || 'Collection'} (copy)` };
}

async function uniqueSlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? `${base}-copy` : `${base}-copy-${i + 1}`;
    const { data } = await admin.from('collections').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-copy-${Date.now()}`;
}

export async function duplicateCollection(id: string, actorId?: string): Promise<{ id: string }> {
  const src = await crud.getById(id);
  if (!src) throw new Error('Collection not found.');
  const slug = await uniqueSlug(src.slug || 'collection');
  return crud.save(
    {
      slug,
      title: withCopySuffix(src.title),
      imagePath: src.imagePath,
      bannerPath: src.bannerPath,
      position: src.position,
      isFeatured: false,
      seo: src.seo,
      noindex: src.noindex,
    },
    actorId,
  );
}

/**
 * Delete many in ONE set-based statement (atomic + accurate count). Clears the
 * loose-coupled media_usages first (no FK), mirroring crud.remove.
 */
export async function bulkDeleteCollections(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  await admin.from('media_usages').delete().eq('entity_table', 'collections').in('entity_id', ids);
  const { data, error } = await admin.from('collections').delete().in('id', ids).select('id');
  if (error) throw new Error(error.message || 'Could not delete the selected collections.');
  return data?.length ?? 0;
}
