import 'server-only';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { syncEntityUsages } from '@/lib/server/media';
import type { DiscountType, LocalizedText } from '@/lib/utils';

/**
 * Admin-side Products data + write layer (Slice 6 — Products end-to-end).
 *
 * Every function here runs through the service-role client (`getSupabaseAdmin`),
 * which bypasses RLS — this is the authorized "service-role only" write posture:
 * WHO may call these is gated by capability checks in the Server Actions /
 * Route Handlers above (catalog.view / catalog.manage), NOT by DB write policies.
 *
 * No new tables: this drives the existing `products` (0001 + 0003 SEO + 0004
 * curation + 0005 configurator), `product_images`, `product_categories`, and
 * reconciles the media usage registry (`media_usages`, 0006) on every save —
 * honoring the 0006 "the CMS write layer OWNS media_usages" contract.
 */

const empty: LocalizedText = { he: '', en: '' };

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

function asLocalizedList(v: unknown): LocalizedText[] {
  return Array.isArray(v) ? v.map(asLocalized) : [];
}

/** Product lifecycle status (0009 widened the DB CHECK to include 'archived'). */
export type ProductStatus = 'draft' | 'published' | 'archived';

/** Coerce any DB value to a valid lifecycle status (preserves 'archived'). */
function normalizeStatus(v: unknown): ProductStatus {
  return v === 'published' ? 'published' : v === 'archived' ? 'archived' : 'draft';
}

// ── List ──────────────────────────────────────────────────────────────────

export type ProductListRow = {
  id: string;
  slug: string;
  name: LocalizedText;
  imagePath: string | null;
  basePrice: number;
  discountType: DiscountType;
  discountValue: number | null;
  status: string;
  detailStatus: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  updatedAt: string;
};

/** Sortable columns the list page exposes (maps to a real DB column). */
export type ProductSort = 'name' | 'price' | 'status' | 'updated';

const SORT_COLUMNS: Record<ProductSort, string> = {
  name: 'name->>he',
  price: 'base_price',
  status: 'status',
  updated: 'updated_at',
};

export type ListProductsParams = {
  q?: string;
  status?: string;
  sort?: ProductSort;
  dir?: 'asc' | 'desc';
  /** 1-based page number. */
  page?: number;
  pageSize?: number;
};

/** Paginated result: the page of rows plus the total matching count. */
export type ProductListResult = { rows: ProductListRow[]; total: number };

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

export async function listProductsAdmin(
  params: ListProductsParams = {},
): Promise<ProductListResult> {
  const admin = getSupabaseAdmin();

  const sortKey: ProductSort = params.sort && params.sort in SORT_COLUMNS ? params.sort : 'updated';
  const ascending = params.dir === 'asc';
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.pageSize ?? DEFAULT_PAGE_SIZE)));

  // Broadened search: slug, sku, and BOTH localized names (was Hebrew-name-only).
  // `*` is the wildcard inside an or() filter string; strip the chars that would
  // break the PostgREST filter grammar (and the `%`/`_` LIKE wildcards) so user
  // input can't void or silently widen the query.
  const q = params.q?.trim().replace(/[%_,()*]/g, ' ').trim();
  const orFilter = q
    ? `slug.ilike.*${q}*,sku.ilike.*${q}*,name->>he.ilike.*${q}*,name->>en.ilike.*${q}*`
    : null;
  const status = params.status?.trim() || null;

  // 1) Count first (head:true → no rows transferred) so the page can be clamped
  //    to the available range. An over-range .range() request returns HTTP 416,
  //    which supabase-js reports as an error — without this clamp a non-empty
  //    catalog would render as "0 products" (e.g. after bulk-deleting the last
  //    page while a stale ?page=N stays in the URL).
  let countQuery = admin.from('products').select('id', { count: 'exact', head: true });
  if (status) countQuery = countQuery.eq('status', status);
  if (orFilter) countQuery = countQuery.or(orFilter);
  const { count, error: countError } = await countQuery;
  if (countError) {
    console.error('[listProductsAdmin] count query failed:', countError);
    return { rows: [], total: 0 };
  }
  const total = count ?? 0;
  if (total === 0) return { rows: [], total: 0 };

  const maxPage = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, Math.floor(params.page ?? 1)), maxPage);
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  // 2) Page of rows (within range, so no 416).
  let dataQuery = admin
    .from('products')
    .select(
      'id, slug, name, image_path, base_price, discount_type, discount_value, status, detail_status, is_featured, is_best_seller, updated_at',
    )
    // Stable, deterministic ordering: chosen column, then id as the tiebreaker.
    .order(SORT_COLUMNS[sortKey], { ascending })
    .order('id', { ascending: true })
    .range(from, to);
  if (status) dataQuery = dataQuery.eq('status', status);
  if (orFilter) dataQuery = dataQuery.or(orFilter);

  const { data, error } = await dataQuery;
  if (error || !data) {
    console.error('[listProductsAdmin] fetch query failed:', error);
    return { rows: [], total };
  }

  const rows = data.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    name: asLocalized(r.name),
    imagePath: (r.image_path as string | null) ?? null,
    basePrice: Number(r.base_price ?? 0),
    discountType: ((r.discount_type as DiscountType | null) ?? 'percentage'),
    discountValue: r.discount_value != null ? Number(r.discount_value) : null,
    status: (r.status as string) ?? 'draft',
    detailStatus: (r.detail_status as string) ?? 'draft',
    isFeatured: !!r.is_featured,
    isBestSeller: !!r.is_best_seller,
    updatedAt: r.updated_at as string,
  }));

  return { rows, total: count ?? rows.length };
}

// ── Category options (for the product↔category picker) ──────────────────────

export type CategoryOption = { id: string; name: LocalizedText; type: string };

export async function listCategoryOptions(): Promise<CategoryOption[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('categories')
    .select('id, name, type, position')
    .order('position', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id as string,
    name: asLocalized(r.name),
    type: (r.type as string) ?? 'item',
  }));
}

// ── Edit (single product, fully hydrated) ───────────────────────────────────

export type ProductEditData = {
  id: string;
  slug: string;
  name: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  sku: string;
  basePrice: number;
  discountType: DiscountType;
  discountValue: number | null;
  status: ProductStatus;
  detailStatus: 'draft' | 'published';
  isBestSeller: boolean;
  isFeatured: boolean;
  deliveryDays: number | null;
  productionDaysMin: number | null;
  productionDaysMax: number | null;
  highlights: LocalizedText[];
  imagePath: string;
  gallery: string[];
  categoryIds: string[];
  seo: Record<string, unknown>;
  noindex: boolean;
  updatedAt: string;
};

export async function getProductForEdit(id: string): Promise<ProductEditData | null> {
  const admin = getSupabaseAdmin();
  const { data: p, error } = await admin.from('products').select('*').eq('id', id).maybeSingle();
  if (error || !p) return null;

  const [imagesRes, catsRes] = await Promise.all([
    admin.from('product_images').select('storage_path, position').eq('product_id', id).order('position', { ascending: true }),
    admin.from('product_categories').select('category_id').eq('product_id', id),
  ]);

  return {
    id: p.id as string,
    slug: p.slug as string,
    name: asLocalized(p.name),
    subtitle: asLocalized(p.subtitle),
    description: asLocalized(p.description),
    sku: (p.sku as string | null) ?? '',
    basePrice: Number(p.base_price ?? 0),
    discountType: ((p.discount_type as DiscountType | null) ?? 'percentage'),
    // Prefer the unified value; fall back to the legacy percent so an un-migrated
    // row still edits correctly (0010 backfills discount_value going forward).
    discountValue:
      p.discount_value != null
        ? Number(p.discount_value)
        : p.discount_pct != null
          ? Number(p.discount_pct)
          : null,
    status: normalizeStatus(p.status),
    detailStatus: (p.detail_status as string) === 'published' ? 'published' : 'draft',
    isBestSeller: !!p.is_best_seller,
    isFeatured: !!p.is_featured,
    deliveryDays: (p.delivery_days as number | null) ?? null,
    productionDaysMin: (p.production_days_min as number | null) ?? null,
    productionDaysMax: (p.production_days_max as number | null) ?? null,
    highlights: asLocalizedList(p.highlights),
    imagePath: (p.image_path as string | null) ?? '',
    gallery: (imagesRes.data ?? []).map((r) => r.storage_path as string),
    categoryIds: (catsRes.data ?? []).map((r) => r.category_id as string),
    seo: (p.seo as Record<string, unknown>) ?? {},
    noindex: !!p.noindex,
    updatedAt: (p.updated_at as string) ?? '',
  };
}

// ── Save (create or update) ─────────────────────────────────────────────────

export interface SaveProductInput {
  id?: string;
  slug: string;
  name: LocalizedText;
  subtitle?: LocalizedText;
  description?: LocalizedText;
  sku?: string | null;
  basePrice: number;
  discountType: DiscountType;
  discountValue?: number | null;
  status: ProductStatus;
  detailStatus?: 'draft' | 'published';
  isBestSeller: boolean;
  isFeatured: boolean;
  deliveryDays?: number | null;
  productionDaysMin?: number | null;
  productionDaysMax?: number | null;
  highlights?: LocalizedText[];
  imagePath?: string;
  gallery?: string[];
  categoryIds?: string[];
  seo?: Record<string, unknown>;
  noindex?: boolean;
}

/** Map known Postgres error codes to author-friendly messages. */
function friendlyDbError(error: { code?: string; message?: string } | null): string {
  if (!error) return 'Could not save the product.';
  if (error.code === '23505') {
    if (error.message?.includes('slug')) return 'That slug is already in use by another product.';
    if (error.message?.includes('sku')) return 'That SKU is already in use by another product.';
    return 'A product with one of these unique values already exists.';
  }
  if (error.code === '23514' && error.message?.includes('slug')) {
    return 'Slug must be lowercase letters, numbers and single hyphens (e.g. "oak-bed-frame").';
  }
  // 22P02 = invalid text representation, e.g. a decimal sent to an int column.
  if (error.code === '22P02') {
    return 'One of the number fields has an invalid value (percentage discounts and day counts must be whole numbers).';
  }
  // PGRST204 = column not in the schema cache → a required migration is unapplied.
  // The discount columns (0010) are written on every product save, so a DB missing
  // 0010 rejects ALL saves — surface an actionable message instead of the raw error.
  if (error.code === 'PGRST204' || /discount_type|discount_value/.test(error.message ?? '')) {
    return 'The product discount columns are missing. Apply migration 0010 in Supabase (SQL Editor), then save again.';
  }
  return error.message || 'Could not save the product.';
}

export async function saveProduct(
  input: SaveProductInput,
  actorId?: string,
): Promise<{ id: string }> {
  const admin = getSupabaseAdmin();

  const row = {
    slug: input.slug.trim(),
    name: input.name,
    subtitle: input.subtitle ?? null,
    description: input.description ?? null,
    sku: input.sku?.trim() ? input.sku.trim() : null,
    base_price: input.basePrice,
    // Unified discount model (0010). discount_pct is KEPT consistent (the percent
    // for a percentage discount, else null) so the legacy column never contradicts
    // the new one — see lib/utils.ts::resolveDiscount.
    discount_type: input.discountType,
    discount_value: input.discountValue ?? null,
    discount_pct: input.discountType === 'percentage' ? (input.discountValue ?? null) : null,
    status: input.status,
    detail_status: input.detailStatus ?? 'draft',
    is_best_seller: input.isBestSeller,
    is_featured: input.isFeatured,
    delivery_days: input.deliveryDays ?? null,
    production_days_min: input.productionDaysMin ?? null,
    production_days_max: input.productionDaysMax ?? null,
    highlights: input.highlights ?? [],
    image_path: input.imagePath?.trim() ? input.imagePath.trim() : null,
    seo: input.seo ?? {},
    noindex: !!input.noindex,
    updated_by: actorId ?? null,
  };

  let productId = input.id;

  if (productId) {
    // .select().maybeSingle() so a stale id (e.g. deleted in another tab between
    // load and save) surfaces as an error instead of a silent 0-row no-op that
    // reports success while nothing persisted.
    const { data, error } = await admin
      .from('products')
      .update(row)
      .eq('id', productId)
      .select('id')
      .maybeSingle();
    if (error) throw new Error(friendlyDbError(error));
    if (!data) throw new Error('Product not found — it may have been deleted.');
  } else {
    const { data, error } = await admin
      .from('products')
      .insert({ ...row, created_by: actorId ?? null })
      .select('id')
      .single();
    if (error || !data) throw new Error(friendlyDbError(error));
    productId = data.id as string;
  }

  // Replace gallery (product_images) — delete + re-insert with positions.
  // De-dupe (mirrors the category links below) so the server layer is
  // self-defending regardless of caller — there's no DB unique constraint on
  // (product_id, storage_path).
  const gallery = Array.from(new Set((input.gallery ?? []).filter(Boolean)));
  await admin.from('product_images').delete().eq('product_id', productId);
  if (gallery.length) {
    const { error } = await admin
      .from('product_images')
      .insert(gallery.map((path, i) => ({ product_id: productId, storage_path: path, position: i })));
    if (error) throw new Error('Saved the product, but the gallery could not be stored: ' + error.message);
  }

  // Replace category links (product_categories).
  const categoryIds = Array.from(new Set((input.categoryIds ?? []).filter(Boolean)));
  await admin.from('product_categories').delete().eq('product_id', productId);
  if (categoryIds.length) {
    const { error } = await admin
      .from('product_categories')
      .insert(categoryIds.map((cid) => ({ product_id: productId, category_id: cid })));
    if (error) throw new Error('Saved the product, but categories could not be linked: ' + error.message);
  }

  // Reconcile the media usage registry (CMS owns media_usages — 0006 contract).
  const ogImage = typeof input.seo?.ogImage === 'string' ? (input.seo.ogImage as string) : '';
  await syncEntityUsages('products', productId, [
    { field: 'image_path', paths: input.imagePath?.trim() ? [input.imagePath.trim()] : [] },
    { field: 'gallery', paths: gallery },
    { field: 'seo.ogImage', paths: ogImage ? [ogImage] : [] },
  ]);

  return { id: productId };
}

// ── Delete ──────────────────────────────────────────────────────────────────

export async function deleteProduct(id: string): Promise<void> {
  const admin = getSupabaseAdmin();
  // product_images / product_categories / configurator rows cascade via FK.
  // media_usages is loose-coupled by value, so clear its rows explicitly.
  await admin.from('media_usages').delete().eq('entity_table', 'products').eq('entity_id', id);
  const { error } = await admin.from('products').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Could not delete the product.');
}

// ── Bulk operations (list-page selection actions) ───────────────────────────

/** Set the lifecycle status on many products at once. Returns rows affected. */
export async function bulkSetProductStatus(
  ids: string[],
  status: ProductStatus,
  actorId?: string,
): Promise<number> {
  const clean = Array.from(new Set(ids.filter(Boolean)));
  if (clean.length === 0) return 0;
  const admin = getSupabaseAdmin();
  // Status-only change → no media/gallery/category reconciliation needed.
  const { error } = await admin
    .from('products')
    .update({ status, updated_by: actorId ?? null })
    .in('id', clean);
  if (error) throw new Error(error.message || 'Could not update the selected products.');
  return clean.length;
}

/**
 * Delete many products. Runs the single-product delete per id so each one clears
 * its media_usages rows (loose-coupled — no FK cascade). Returns rows affected.
 */
export async function bulkDeleteProducts(ids: string[]): Promise<number> {
  const clean = Array.from(new Set(ids.filter(Boolean)));
  for (const id of clean) await deleteProduct(id);
  return clean.length;
}

// ── Duplicate ────────────────────────────────────────────────────────────────

/** Append a "(Copy)" suffix per locale, preserving empties. */
function withCopySuffix(name: LocalizedText): LocalizedText {
  return {
    he: name.he ? `${name.he} (עותק)` : '',
    en: name.en ? `${name.en} (Copy)` : '',
  };
}

/** Find a free `${base}-copy[-N]` slug so a duplicate never collides. */
async function uniqueCopySlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let n = 1; n < 1000; n++) {
    const candidate = n === 1 ? `${base}-copy` : `${base}-copy-${n}`;
    const { data } = await admin.from('products').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  // Extremely unlikely fallback — keep it valid (lowercase/hyphen) and unique-ish.
  return `${base}-copy-${Date.now()}`;
}

/**
 * Duplicate a product into a new DRAFT. Copies content, gallery and category
 * links (via saveProduct, so media usages reconcile too). The copy drops the SKU
 * (unique) and the featured flag (placement shouldn't clone), and starts unlisted.
 */
export async function duplicateProduct(
  id: string,
  actorId?: string,
): Promise<{ id: string }> {
  const src = await getProductForEdit(id);
  if (!src) throw new Error('Product not found.');

  const slug = await uniqueCopySlug(src.slug);
  const input: SaveProductInput = {
    slug,
    name: withCopySuffix(src.name),
    subtitle: src.subtitle,
    description: src.description,
    sku: null, // SKU is unique — a copy can't share it.
    basePrice: src.basePrice,
    discountType: src.discountType,
    discountValue: src.discountValue,
    status: 'draft', // a fresh copy starts unlisted
    detailStatus: 'draft',
    isBestSeller: src.isBestSeller,
    isFeatured: false, // don't clone home-page placement
    deliveryDays: src.deliveryDays,
    productionDaysMin: src.productionDaysMin,
    productionDaysMax: src.productionDaysMax,
    highlights: src.highlights,
    imagePath: src.imagePath,
    gallery: src.gallery,
    categoryIds: src.categoryIds,
    seo: src.seo,
    noindex: src.noindex,
  };
  return saveProduct(input, actorId);
}
