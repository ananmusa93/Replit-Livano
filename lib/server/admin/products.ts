import 'server-only';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { syncEntityUsages } from '@/lib/server/media';
import type { DiscountType, LocalizedText } from '@/lib/utils';
import type { ConfiguratorConfig } from '@/lib/configurator/registry';
import { listFabricCatalogOptions } from '@/lib/server/admin/fabric-catalogs';
import { listSizeEngineOptions } from '@/lib/server/admin/size-engines';
import { listAddonOptions } from '@/lib/server/admin/addons';
import { normalizeInfoTabs, type ProductInfoTab } from '@/lib/config/product-info-tabs';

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

/** A lightweight {id,name} reference used for the Categories/Collections columns. */
export type TaxonomyRef = { id: string; name: LocalizedText };

export type ProductListRow = {
  id: string;
  slug: string;
  name: LocalizedText;
  sku: string | null;
  imagePath: string | null;
  basePrice: number;
  discountType: DiscountType;
  discountValue: number | null;
  status: string;
  detailStatus: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  updatedAt: string;
  categories: TaxonomyRef[];
  collections: TaxonomyRef[];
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
  /** Membership filters — products linked to this category / collection. */
  categoryId?: string;
  collectionId?: string;
  /** Curation flags. */
  featured?: boolean;
  bestseller?: boolean;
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

/** Per-page Categories + Collections names for the list columns (batched). */
async function loadProductTaxonomy(
  admin: ReturnType<typeof getSupabaseAdmin>,
  productIds: string[],
): Promise<{ categories: Map<string, TaxonomyRef[]>; collections: Map<string, TaxonomyRef[]> }> {
  const categories = new Map<string, TaxonomyRef[]>();
  const collections = new Map<string, TaxonomyRef[]>();
  if (productIds.length === 0) return { categories, collections };

  const [pc, pcol] = await Promise.all([
    admin.from('product_categories').select('product_id, category_id').in('product_id', productIds),
    admin.from('product_collections').select('product_id, collection_id').in('product_id', productIds),
  ]);

  const catIds = Array.from(new Set((pc.data ?? []).map((r) => r.category_id as string)));
  const colIds = Array.from(new Set((pcol.data ?? []).map((r) => r.collection_id as string)));

  let cats: Record<string, any>[] = [];
  if (catIds.length) {
    const { data } = await admin.from('categories').select('id, name').in('id', catIds);
    cats = data ?? [];
  }
  let cols: Record<string, any>[] = [];
  if (colIds.length) {
    const { data } = await admin.from('collections').select('id, title').in('id', colIds);
    cols = data ?? [];
  }

  const catName = new Map<string, LocalizedText>(cats.map((c) => [c.id as string, asLocalized(c.name)]));
  const colName = new Map<string, LocalizedText>(cols.map((c) => [c.id as string, asLocalized(c.title)]));

  for (const r of pc.data ?? []) {
    const name = catName.get(r.category_id as string);
    if (!name) continue;
    const arr = categories.get(r.product_id as string) ?? [];
    arr.push({ id: r.category_id as string, name });
    categories.set(r.product_id as string, arr);
  }
  for (const r of pcol.data ?? []) {
    const name = colName.get(r.collection_id as string);
    if (!name) continue;
    const arr = collections.get(r.product_id as string) ?? [];
    arr.push({ id: r.collection_id as string, name });
    collections.set(r.product_id as string, arr);
  }
  return { categories, collections };
}

export async function listProductsAdmin(
  params: ListProductsParams = {},
): Promise<ProductListResult> {
  const admin = getSupabaseAdmin();

  const sortKey: ProductSort = params.sort && params.sort in SORT_COLUMNS ? params.sort : 'updated';
  const ascending = params.dir === 'asc';
  const pageSize = Math.min(MAX_PAGE_SIZE, Math.max(1, Math.floor(params.pageSize ?? DEFAULT_PAGE_SIZE)));

  // Broadened search: slug, sku, and BOTH localized names. `*` is the or() wildcard;
  // strip chars that would break the PostgREST filter grammar (+ the %/_ LIKE wildcards).
  const q = params.q?.trim().replace(/[%_,()*]/g, ' ').trim();
  const orFilter = q
    ? `slug.ilike.*${q}*,sku.ilike.*${q}*,name->>he.ilike.*${q}*,name->>en.ilike.*${q}*`
    : null;
  const status = params.status?.trim() || null;

  // Membership filters use a PostgREST INNER-JOIN embed (filtered server-side), NOT a
  // materialized id allowlist — so a large category/collection can't blow the request-URI
  // limit (HTTP 414) or collapse into a false "0 products". Both present → a product must
  // match BOTH (AND / intersection). The embedded child rows are ignored by the mapper.
  const withJoins = (base: string) => {
    let s = base;
    if (params.categoryId) s += ', product_categories!inner(category_id)';
    if (params.collectionId) s += ', product_collections!inner(collection_id)';
    return s;
  };

  // Apply every filter identically to the count and the data query so they agree.
  // (Typed `any` to avoid threading the PostgREST builder generics through here.)
  const applyFilters = (query: any) => {
    let qy = query;
    if (status) qy = qy.eq('status', status);
    if (orFilter) qy = qy.or(orFilter);
    if (params.featured) qy = qy.eq('is_featured', true);
    if (params.bestseller) qy = qy.eq('is_best_seller', true);
    if (params.categoryId) qy = qy.eq('product_categories.category_id', params.categoryId);
    if (params.collectionId) qy = qy.eq('product_collections.collection_id', params.collectionId);
    return qy;
  };

  const DATA_COLUMNS =
    'id, slug, name, sku, image_path, base_price, discount_type, discount_value, status, detail_status, is_featured, is_best_seller, updated_at';

  // 1) Count first → clamp the page (over-range .range() = HTTP 416 → "0 products").
  const { count, error: countError } = await applyFilters(
    admin.from('products').select(withJoins('id'), { count: 'exact', head: true }),
  );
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
  const { data, error } = await applyFilters(
    admin.from('products').select(withJoins(DATA_COLUMNS)),
  )
    .order(SORT_COLUMNS[sortKey], { ascending })
    .order('id', { ascending: true })
    .range(from, to);

  if (error || !data) {
    console.error('[listProductsAdmin] fetch query failed:', error);
    return { rows: [], total };
  }

  // 3) Resolve Categories + Collections names for this page (list columns).
  const taxonomy = await loadProductTaxonomy(admin, data.map((r: Record<string, any>) => r.id as string));

  const rows: ProductListRow[] = data.map((r: Record<string, any>) => ({
    id: r.id as string,
    slug: r.slug as string,
    name: asLocalized(r.name),
    sku: (r.sku as string | null) ?? null,
    imagePath: (r.image_path as string | null) ?? null,
    basePrice: Number(r.base_price ?? 0),
    discountType: ((r.discount_type as DiscountType | null) ?? 'percentage'),
    discountValue: r.discount_value != null ? Number(r.discount_value) : null,
    status: (r.status as string) ?? 'draft',
    detailStatus: (r.detail_status as string) ?? 'draft',
    isFeatured: !!r.is_featured,
    isBestSeller: !!r.is_best_seller,
    updatedAt: r.updated_at as string,
    categories: taxonomy.categories.get(r.id as string) ?? [],
    collections: taxonomy.collections.get(r.id as string) ?? [],
  }));

  return { rows, total };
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

// ── Collection options (for the product↔collection picker) ──────────────────

export type CollectionOption = { id: string; name: LocalizedText };

export async function listCollectionOptions(): Promise<CollectionOption[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('collections')
    .select('id, title, position')
    .order('position', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id as string, name: asLocalized(r.title) }));
}

// ── Product options (for manual product selection in the Visual Builder) ─────

export type ProductOption = { id: string; name: LocalizedText };

export async function listProductOptions(limit = 200): Promise<ProductOption[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('products')
    .select('id, name, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id as string, name: asLocalized(r.name) }));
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
  collectionIds: string[];
  /** Per-product configurator config (Layer 2). null = uses the default template. */
  configurator: ConfiguratorConfig | null;
  /** Per-product Product Information tabs (Product Information Engine). */
  infoTabs: ProductInfoTab[];
  seo: Record<string, unknown>;
  noindex: boolean;
  updatedAt: string;
};

/** DB product_tabs row → the shared ProductInfoTab shape (admin editor). */
function rowToInfoTab(r: Record<string, any>): ProductInfoTab {
  return normalizeInfoTabs([
    {
      key: r.key,
      title: r.title,
      body: r.body,
      bullets: r.bullets,
      image: r.image_path,
      showDimensions: r.show_dimensions,
      enabled: r.is_visible,
    },
  ])[0];
}

/** Normalize a DB `configurator` jsonb value to a typed config (or null). */
function asConfiguratorConfig(v: unknown): ConfiguratorConfig | null {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as ConfiguratorConfig) : null;
}

export async function getProductForEdit(id: string): Promise<ProductEditData | null> {
  const admin = getSupabaseAdmin();
  const { data: p, error } = await admin.from('products').select('*').eq('id', id).maybeSingle();
  if (error || !p) return null;

  const [imagesRes, catsRes, collsRes, tabsRes] = await Promise.all([
    admin.from('product_images').select('storage_path, position').eq('product_id', id).order('position', { ascending: true }),
    admin.from('product_categories').select('category_id').eq('product_id', id).order('position', { ascending: true }),
    admin.from('product_collections').select('collection_id').eq('product_id', id).order('position', { ascending: true }),
    admin
      .from('product_tabs')
      .select('key, title, body, bullets, image_path, show_dimensions, is_visible, position')
      .eq('product_id', id)
      .order('position', { ascending: true }),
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
    collectionIds: (collsRes.data ?? []).map((r) => r.collection_id as string),
    configurator: asConfiguratorConfig(p.configurator),
    infoTabs: (tabsRes.data ?? []).map(rowToInfoTab),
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
  collectionIds?: string[];
  /** Per-product configurator config. null clears it (→ default template); omit to leave unchanged. */
  configurator?: ConfiguratorConfig | null;
  /** Per-product Product Information tabs. Omit to leave the tabs unchanged. */
  infoTabs?: ProductInfoTab[];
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

/**
 * Keep only ids that still exist in `table`. Drops a stale editor selection (e.g. a
 * category/collection deleted in another tab) so the delete-then-insert link replace
 * below can't hit an FK violation and wipe the links mid-save.
 */
async function filterExistingIds(
  admin: ReturnType<typeof getSupabaseAdmin>,
  table: 'categories' | 'collections',
  ids: string[],
): Promise<string[]> {
  if (ids.length === 0) return [];
  const { data } = await admin.from(table).select('id').in('id', ids);
  const live = new Set((data ?? []).map((r) => r.id as string));
  return ids.filter((id) => live.has(id));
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
    // Per-product configurator (Layer 2). Written only when the caller provides it
    // (undefined → leave the column untouched, so non-editor saves never clobber it).
    ...(input.configurator !== undefined ? { configurator: input.configurator } : {}),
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

  // Replace category links (product_categories). The Product Editor is the single
  // source of truth for both taxonomies; position preserves authoring order for a
  // future drag-and-drop reorder (column added in 0011).
  const categoryIds = await filterExistingIds(admin, 'categories', Array.from(new Set((input.categoryIds ?? []).filter(Boolean))));
  await admin.from('product_categories').delete().eq('product_id', productId);
  if (categoryIds.length) {
    const { error } = await admin
      .from('product_categories')
      .insert(categoryIds.map((cid, i) => ({ product_id: productId, category_id: cid, position: i })));
    if (error) throw new Error('Saved the product, but categories could not be linked: ' + error.message);
  }

  // Replace collection links (product_collections) — mirrors categories.
  const collectionIds = await filterExistingIds(admin, 'collections', Array.from(new Set((input.collectionIds ?? []).filter(Boolean))));
  await admin.from('product_collections').delete().eq('product_id', productId);
  if (collectionIds.length) {
    const { error } = await admin
      .from('product_collections')
      .insert(collectionIds.map((cid, i) => ({ product_id: productId, collection_id: cid, position: i })));
    if (error) throw new Error('Saved the product, but collections could not be linked: ' + error.message);
  }

  // Replace Product Information tabs (product_tabs) — delete + re-insert with
  // position, mirroring the gallery. Only when the caller provides them (the
  // product editor's Information tab co-saves; non-editor saves leave them intact).
  let tabImagePaths: string[] = [];
  if (input.infoTabs !== undefined) {
    const tabs = normalizeInfoTabs(input.infoTabs);
    tabImagePaths = Array.from(new Set(tabs.map((t) => t.image?.trim()).filter((p): p is string => !!p)));
    await admin.from('product_tabs').delete().eq('product_id', productId);
    if (tabs.length) {
      const { error } = await admin.from('product_tabs').insert(
        tabs.map((t, i) => ({
          product_id: productId,
          key: t.key,
          title: t.title,
          body: t.body,
          bullets: t.bullets ?? [],
          image_path: t.image?.trim() ? t.image.trim() : null,
          show_dimensions: !!t.showDimensions,
          is_visible: t.enabled !== false,
          position: i,
        })),
      );
      if (error) throw new Error('Saved the product, but the information tabs could not be stored: ' + error.message);
    }
  } else {
    // Tabs untouched → preserve their existing image usages in the registry.
    const { data } = await admin.from('product_tabs').select('image_path').eq('product_id', productId);
    tabImagePaths = Array.from(new Set((data ?? []).map((r) => (r.image_path as string | null) ?? '').filter(Boolean)));
  }

  // Reconcile the media usage registry (CMS owns media_usages — 0006 contract).
  const ogImage = typeof input.seo?.ogImage === 'string' ? (input.seo.ogImage as string) : '';
  await syncEntityUsages('products', productId, [
    { field: 'image_path', paths: input.imagePath?.trim() ? [input.imagePath.trim()] : [] },
    { field: 'gallery', paths: gallery },
    { field: 'info_tabs', paths: tabImagePaths },
    { field: 'seo.ogImage', paths: ogImage ? [ogImage] : [] },
  ]);

  return { id: productId };
}

// ── Delete ──────────────────────────────────────────────────────────────────

export async function deleteProduct(id: string): Promise<void> {
  const admin = getSupabaseAdmin();
  // product_images / product_categories / product_collections / configurator rows
  // cascade via FK. media_usages is loose-coupled by value, so clear its rows explicitly.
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

/** Set the featured flag on many products at once. Returns rows affected. */
export async function bulkSetProductFeatured(
  ids: string[],
  isFeatured: boolean,
  actorId?: string,
): Promise<number> {
  const clean = Array.from(new Set(ids.filter(Boolean)));
  if (clean.length === 0) return 0;
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from('products')
    .update({ is_featured: isFeatured, updated_by: actorId ?? null })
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

// ── Related products (read-only panels on Category / Collection editors) ─────

/** A product as shown in a Category/Collection "Related Products" panel. */
export type AssignedProduct = {
  id: string;
  slug: string;
  name: LocalizedText;
  imagePath: string | null;
  basePrice: number;
  discountType: DiscountType;
  discountValue: number | null;
  status: string;
  isFeatured: boolean;
};

function mapAssignedProduct(r: Record<string, any>): AssignedProduct {
  return {
    id: r.id as string,
    slug: r.slug as string,
    name: asLocalized(r.name),
    imagePath: (r.image_path as string | null) ?? null,
    basePrice: Number(r.base_price ?? 0),
    discountType: ((r.discount_type as DiscountType | null) ?? 'percentage'),
    discountValue: r.discount_value != null ? Number(r.discount_value) : null,
    status: (r.status as string) ?? 'draft',
    isFeatured: !!r.is_featured,
  };
}

const ASSIGNED_COLUMNS = 'id, slug, name, image_path, base_price, discount_type, discount_value, status, is_featured';

/** Products assigned to a category (via product_categories). For the management panel. */
export async function getProductsByCategory(categoryId: string): Promise<AssignedProduct[]> {
  const admin = getSupabaseAdmin();
  const { data: links } = await admin
    .from('product_categories')
    .select('product_id')
    .eq('category_id', categoryId);
  const ids = (links ?? []).map((r) => r.product_id as string);
  if (ids.length === 0) return [];
  const { data } = await admin.from('products').select(ASSIGNED_COLUMNS).in('id', ids).order('updated_at', { ascending: false });
  return (data ?? []).map(mapAssignedProduct);
}

/** Products assigned to a collection (via product_collections). For the management panel. */
export async function getProductsByCollection(collectionId: string): Promise<AssignedProduct[]> {
  const admin = getSupabaseAdmin();
  const { data: links } = await admin
    .from('product_collections')
    .select('product_id')
    .eq('collection_id', collectionId);
  const ids = (links ?? []).map((r) => r.product_id as string);
  if (ids.length === 0) return [];
  const { data } = await admin.from('products').select(ASSIGNED_COLUMNS).in('id', ids).order('updated_at', { ascending: false });
  return (data ?? []).map(mapAssignedProduct);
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
    collectionIds: src.collectionIds,
    configurator: src.configurator, // a copy keeps the same configurator setup
    infoTabs: src.infoTabs, // a copy keeps the same information tabs
    seo: src.seo,
    noindex: src.noindex,
  };
  return saveProduct(input, actorId);
}

// ── Configurator library options (for the product Configurator tab pickers) ──

export type ConfiguratorOptions = {
  sizeEngines: { id: string; name: LocalizedText }[];
  fabricCatalogs: { id: string; name: LocalizedText }[];
  addons: { id: string; name: LocalizedText }[];
};

/** Active size engines / fabric catalogs / add-ons for the per-product checklists. */
export async function getConfiguratorOptions(): Promise<ConfiguratorOptions> {
  const [sizeEngines, fabricCatalogs, addons] = await Promise.all([
    listSizeEngineOptions(),
    listFabricCatalogOptions(),
    listAddonOptions(),
  ]);
  return { sizeEngines, fabricCatalogs, addons };
}
