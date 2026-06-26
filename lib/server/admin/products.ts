import 'server-only';

import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { syncEntityUsages } from '@/lib/server/media';
import type { LocalizedText } from '@/lib/utils';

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

// ── List ──────────────────────────────────────────────────────────────────

export type ProductListRow = {
  id: string;
  slug: string;
  name: LocalizedText;
  imagePath: string | null;
  basePrice: number;
  discountPct: number | null;
  status: string;
  detailStatus: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  updatedAt: string;
};

export async function listProductsAdmin(
  params: { q?: string; status?: string } = {},
): Promise<ProductListRow[]> {
  const admin = getSupabaseAdmin();
  let query = admin
    .from('products')
    .select(
      'id, slug, name, image_path, base_price, discount_pct, status, detail_status, is_featured, is_best_seller, updated_at',
    )
    .order('updated_at', { ascending: false })
    .limit(300);

  const q = params.q?.trim();
  if (q) query = query.ilike('name->>he', `%${q}%`);
  if (params.status) query = query.eq('status', params.status);

  const { data, error } = await query;
  if (error || !data) return [];

  return data.map((r) => ({
    id: r.id as string,
    slug: r.slug as string,
    name: asLocalized(r.name),
    imagePath: (r.image_path as string | null) ?? null,
    basePrice: Number(r.base_price ?? 0),
    discountPct: (r.discount_pct as number | null) ?? null,
    status: (r.status as string) ?? 'draft',
    detailStatus: (r.detail_status as string) ?? 'draft',
    isFeatured: !!r.is_featured,
    isBestSeller: !!r.is_best_seller,
    updatedAt: r.updated_at as string,
  }));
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
  discountPct: number | null;
  status: 'draft' | 'published';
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
    discountPct: (p.discount_pct as number | null) ?? null,
    status: ((p.status as string) ?? 'draft') === 'published' ? 'published' : 'draft',
    detailStatus: ((p.detail_status as string) ?? 'draft') === 'published' ? 'published' : 'draft',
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
  discountPct?: number | null;
  status: 'draft' | 'published';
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
    discount_pct: input.discountPct ?? null,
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
    const { error } = await admin.from('products').update(row).eq('id', productId);
    if (error) throw new Error(friendlyDbError(error));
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
  const gallery = (input.gallery ?? []).filter(Boolean);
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
