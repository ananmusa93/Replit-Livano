import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createCrud, type DbRowDraft } from '@/lib/server/admin/crud-factory';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Categories data layer (Slice 3) — built on the shared {@link createCrud}
 * factory. Single-table entity (no child relations); product↔category links are
 * owned by the Product editor (product_categories), so they're NOT touched here.
 *
 * Authorization is enforced in the Server Actions (catalog.manage); the factory
 * runs through the service-role client (RLS bypass).
 */

const empty: LocalizedText = { he: '', en: '' };

export type CategoryType = 'item' | 'room' | 'brand';
export const CATEGORY_TYPES: CategoryType[] = ['item', 'room', 'brand'];

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

function normalizeType(v: unknown): CategoryType {
  return v === 'room' || v === 'brand' ? v : 'item';
}

function seoObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

/** Extract a bucket-relative og image path from a seo object, if present. */
function seoOgPaths(seo: Record<string, unknown> | undefined): string[] {
  const og = seo?.ogImage;
  return typeof og === 'string' && og.trim() ? [og.trim()] : [];
}

/** One rich admin shape used by both the list and the editor. */
export interface AdminCategory {
  id: string;
  slug: string;
  name: LocalizedText;
  type: CategoryType;
  parentId: string | null;
  imagePath: string;
  bannerPath: string;
  position: number;
  isVisible: boolean;
  isFeatured: boolean;
  productCount: number;
  seo: Record<string, unknown>;
  noindex: boolean;
  updatedAt: string;
}

export interface SaveCategoryInput {
  id?: string;
  slug: string;
  name: LocalizedText;
  type: CategoryType;
  parentId?: string | null;
  imagePath?: string;
  bannerPath?: string;
  position?: number;
  isVisible: boolean;
  isFeatured: boolean;
  seo?: Record<string, unknown>;
  noindex?: boolean;
}

function fromRow(r: Record<string, any>): AdminCategory {
  return {
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    name: asLocalized(r.name),
    type: normalizeType(r.type),
    parentId: (r.parent_id as string | null) ?? null,
    imagePath: (r.image_path as string | null) ?? '',
    bannerPath: (r.banner_path as string | null) ?? '',
    position: Number(r.position ?? 0),
    isVisible: r.is_visible ?? true,
    isFeatured: !!r.is_featured,
    productCount: Number(r.product_count ?? 0),
    seo: seoObj(r.seo),
    noindex: !!r.noindex,
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function toRow(input: SaveCategoryInput): DbRowDraft {
  return {
    slug: input.slug.trim(),
    name: input.name, // jsonb NOT NULL (always provided)
    type: input.type,
    parent_id: input.parentId ?? null, // nullable FK
    image_path: input.imagePath?.trim() ? input.imagePath.trim() : null,
    banner_path: input.bannerPath?.trim() ? input.bannerPath.trim() : null,
    position: input.position ?? 0,
    is_visible: input.isVisible,
    is_featured: input.isFeatured,
    seo: input.seo ?? {}, // jsonb NOT NULL DEFAULT '{}' (see defaultedColumns)
    noindex: !!input.noindex,
  };
}

const LIST_COLUMNS =
  'id, slug, name, type, parent_id, image_path, banner_path, position, is_visible, is_featured, product_count, seo, noindex, updated_at';

const crud = createCrud<AdminCategory, SaveCategoryInput>({
  table: 'categories',
  listColumns: LIST_COLUMNS,
  order: { column: 'position', ascending: true },
  searchColumns: ['name->>he', 'name->>en', 'slug'],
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

export const listCategories = crud.list;
export const getCategory = crud.getById;
export const saveCategory = crud.save;
export const deleteCategory = crud.remove;

/**
 * Parent-picker options. Excludes the category itself AND its descendants, so a
 * category can never be parented under its own subtree (cycle prevention — the
 * tree has no DB-level cycle guard).
 */
export type CategoryOption = { id: string; name: LocalizedText };
export async function listCategoryParents(excludeId?: string): Promise<CategoryOption[]> {
  const cats = await crud.list({ limit: 300 });
  const blocked = new Set<string>();
  if (excludeId) {
    blocked.add(excludeId);
    const childrenOf = new Map<string, string[]>();
    for (const c of cats) {
      if (c.parentId) (childrenOf.get(c.parentId) ?? childrenOf.set(c.parentId, []).get(c.parentId)!).push(c.id);
    }
    const stack = [excludeId];
    while (stack.length) {
      for (const child of childrenOf.get(stack.pop()!) ?? []) {
        if (!blocked.has(child)) {
          blocked.add(child);
          stack.push(child);
        }
      }
    }
  }
  return cats.filter((c) => !blocked.has(c.id)).map((c) => ({ id: c.id, name: c.name }));
}

/* ── Duplicate + bulk (small wrappers over the crud primitives) ──────────── */

function withCopySuffix(name: LocalizedText): LocalizedText {
  return { he: name.he ? `${name.he} (نسخة)` : '', en: `${name.en || 'Category'} (copy)` };
}

async function uniqueSlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? `${base}-copy` : `${base}-copy-${i + 1}`;
    const { data } = await admin.from('categories').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-copy-${Date.now()}`;
}

export async function duplicateCategory(id: string, actorId?: string): Promise<{ id: string }> {
  const src = await crud.getById(id);
  if (!src) throw new Error('Category not found.');
  const slug = await uniqueSlug(src.slug || 'category');
  return crud.save(
    {
      slug,
      name: withCopySuffix(src.name),
      type: src.type,
      parentId: src.parentId,
      imagePath: src.imagePath,
      bannerPath: src.bannerPath,
      position: src.position,
      isVisible: false, // a fresh copy starts hidden
      isFeatured: false,
      seo: src.seo,
      noindex: src.noindex,
    },
    actorId,
  );
}

export async function bulkSetCategoryVisibility(
  ids: string[],
  isVisible: boolean,
  actorId?: string,
): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  const { error, count } = await admin
    .from('categories')
    .update({ is_visible: isVisible, updated_by: actorId ?? null }, { count: 'exact' })
    .in('id', ids);
  if (error) throw new Error(error.message || 'Could not update the selected categories.');
  return count ?? 0; // honest: don't assume every supplied id matched
}

/**
 * Delete many in ONE set-based statement (atomic + an accurate affected-row count
 * via .select, unlike a per-id loop). Clears the loose-coupled media_usages first
 * (no FK), mirroring crud.remove. product_categories rows cascade via FK.
 */
export async function bulkDeleteCategories(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  await admin.from('media_usages').delete().eq('entity_table', 'categories').in('entity_id', ids);
  const { data, error } = await admin.from('categories').delete().in('id', ids).select('id');
  if (error) throw new Error(error.message || 'Could not delete the selected categories.');
  return data?.length ?? 0;
}
