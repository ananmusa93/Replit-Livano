import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { pick, type LocalizedText } from '@/lib/utils';

/**
 * Product-photo browsing for the Media Library — lets staff find a product's images
 * by category → product (name / SKU) so they can jump back to edit them. Read-only,
 * service-role (RLS-independent); the callers gate on `media.manage`.
 *
 * A product's photos = `products.image_path` (main) + `product_images.storage_path[]`
 * (gallery). Editing happens in the product editor's Images tab.
 */

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { he: '', en: '' };
}

export type CategoryOption = { id: string; name: LocalizedText };

/** All categories (for the filter dropdown), alphabetized by English name. */
export async function listCategoryOptions(): Promise<CategoryOption[]> {
  const admin = getSupabaseAdmin();
  const { data } = await admin.from('categories').select('id, name');
  const out = (data ?? []).map((c) => ({ id: c.id as string, name: asLocalized(c.name) }));
  out.sort((a, b) => (pick(a.name, 'en') || pick(a.name, 'he')).localeCompare(pick(b.name, 'en') || pick(b.name, 'he')));
  return out;
}

export type ProductMediaMatch = { id: string; name: LocalizedText; sku: string | null; imagePath: string | null };

/** Search products by name / SKU / slug, optionally scoped to a category. */
export async function searchProductMedia(query: string, categoryId?: string): Promise<ProductMediaMatch[]> {
  const admin = getSupabaseAdmin();
  const term = query.trim();
  // Category scope uses a PostgREST inner-join (no id-allowlist → no 414).
  let q = categoryId
    ? admin
        .from('products')
        .select('id, name, sku, image_path, product_categories!inner(category_id)')
        .eq('product_categories.category_id', categoryId)
    : admin.from('products').select('id, name, sku, image_path');
  if (term) {
    const safe = term.replace(/[%_,()*]/g, ' '); // strip LIKE/ilike wildcards + filter-grammar chars (matches products.ts)
    q = q.or(`slug.ilike.*${safe}*,sku.ilike.*${safe}*,name->>he.ilike.*${safe}*,name->>en.ilike.*${safe}*`);
  }
  const { data, error } = await q.limit(24);
  if (error || !data) return [];
  return data.map((r) => ({
    id: r.id as string,
    name: asLocalized(r.name),
    sku: (r.sku as string | null) ?? null,
    imagePath: (r.image_path as string | null) ?? null,
  }));
}

export type ProductMedia = { id: string; name: LocalizedText; sku: string | null; editHref: string; images: string[] };

/** A single product's full photo set (main + gallery), deduped, in order. */
export async function getProductMedia(productId: string): Promise<ProductMedia | null> {
  const admin = getSupabaseAdmin();
  const { data: p } = await admin.from('products').select('id, name, sku, image_path').eq('id', productId).maybeSingle();
  if (!p) return null;
  const { data: imgs } = await admin
    .from('product_images')
    .select('storage_path, position')
    .eq('product_id', productId)
    .order('position', { ascending: true });
  const paths = [p.image_path as string | null, ...((imgs ?? []).map((r) => r.storage_path as string))].filter(Boolean) as string[];
  return {
    id: p.id as string,
    name: asLocalized(p.name),
    sku: (p.sku as string | null) ?? null,
    editHref: `/admin/catalog/products/${p.id as string}`,
    images: Array.from(new Set(paths)),
  };
}
