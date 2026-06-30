import { getSupabaseServer } from '@/lib/supabase/server';
import * as seed from '@/lib/data/seed';
import {
  buildDetailFromCatalog,
  getSeedProductDetail,
  productDetails,
} from '@/lib/data/products-detail-seed';
import type { Product } from '@/lib/supabase/types';
import type { ProductDetail, ProductReview, ProductTab } from '@/lib/configurator/types';
import { loadConfiguratorGroups } from '@/lib/server/configurator-loader';

/**
 * Resolve a product's full detail (configurator included), DB-backed with a seed fallback.
 *
 * Fallback rule — mirrors lib/server/pages.ts `getBlogPost` (a COLLECTION):
 *  - Supabase configured + query ok  → the DB is authoritative for EXISTENCE.
 *    A published row is hydrated; a missing slug returns null (→ notFound), never
 *    a phantom seed product. The shop listing (lib/server/catalog.ts) is already
 *    DB-authoritative, so only DB products are ever linked once the DB is live.
 *  - Not configured (seed-only mode) OR a query error → in-repo seed so every
 *    /product/[slug] link still renders (explicit detail → catalog-built default).
 *
 * Hydration model: a DB product is built from the default template baseline
 * (`buildDetailFromCatalog` → consistent price math + the default configurator),
 * then real DB data is overlaid where present (head columns, gallery from
 * product_images, tabs/reviews from their tables). The configurator `groups` are
 * loaded from the DB (products.configurator + the global libraries) via
 * `loadConfiguratorGroups`; a product with no authored config falls back to the
 * default-template `groups` (zero behavior change until it's authored).
 */

type Row = Record<string, any>;

/** DB `products` row → catalog Product (the baseline `buildDetailFromCatalog` needs). */
function rowToCatalogProduct(r: Row): Product {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    image: r.image_path,
    basePrice: Number(r.base_price),
    discountType: r.discount_type ?? 'percentage',
    discountValue: r.discount_value ?? null,
    discountPct: r.discount_pct ?? null,
    rating: Number(r.rating ?? 0),
    reviewCount: r.review_count ?? 0,
    isBestSeller: r.is_best_seller ?? false,
  };
}

/** DB `product_tabs` row → ProductTab (full Product Information Engine shape). */
function mapTab(r: Row): ProductTab {
  const bullets = Array.isArray(r.bullets) ? r.bullets : [];
  const image = (r.image_path as string | null) ?? '';
  return {
    id: r.id,
    label: r.title,
    body: r.body ?? undefined,
    bullets: bullets.length ? bullets : undefined,
    image: image || undefined,
    showDimensions: !!r.show_dimensions,
  };
}

/** DB `product_reviews` row → ProductReview. */
function mapReview(r: Row): ProductReview {
  const media = Array.isArray(r.media)
    ? r.media
        .filter((m: any) => m && (m.type === 'image' || m.type === 'video') && typeof m.url === 'string' && m.url)
        .map((m: any) => ({ type: m.type as 'image' | 'video', url: m.url as string }))
    : [];
  return {
    id: r.id,
    name: r.author,
    city: r.city ?? undefined,
    rating: r.rating ?? 5,
    text: r.body ?? { he: '', en: '' },
    media: media.length ? media : undefined,
  };
}

/** Hydrate a full ProductDetail from a published `products` row + its related data. */
async function hydrateDetail(supabase: NonNullable<ReturnType<typeof getSupabaseServer>>, product: Row): Promise<ProductDetail> {
  const id = product.id as string;

  // Gallery + content + configurator groups in parallel; each degrades safely.
  const [imagesRes, tabsRes, reviewsRes, dbGroups] = await Promise.all([
    supabase.from('product_images').select('storage_path').eq('product_id', id).order('position'),
    supabase.from('product_tabs').select('*').eq('product_id', id).eq('is_visible', true).order('position'),
    supabase
      .from('product_reviews')
      .select('*')
      .eq('product_id', id)
      .eq('is_visible', true)
      .order('created_at', { ascending: false }),
    loadConfiguratorGroups(supabase, product),
  ]);

  const base = buildDetailFromCatalog(rowToCatalogProduct(product));
  const images = (imagesRes.data ?? []).map((r: Row) => r.storage_path).filter(Boolean);
  const tabs = (tabsRes.data ?? []).map(mapTab);
  const reviews = (reviewsRes.data ?? []).map(mapReview);

  // Product Information section visibility (Configurator → details). When a product
  // explicitly disables it, render no tabs; otherwise authored tabs, else the seed.
  const cfg = product.configurator as Record<string, any> | null;
  const detailsHidden = !!(cfg && typeof cfg === 'object' && cfg.details && cfg.details.enabled === false);
  const productionDays =
    product.production_days_min != null && product.production_days_max != null
      ? ([product.production_days_min, product.production_days_max] as [number, number])
      : base.productionDays;

  return {
    ...base,
    sku: product.sku ?? base.sku,
    subtitle: product.subtitle ?? undefined,
    description: product.description ?? base.description,
    deliveryDays: product.delivery_days ?? base.deliveryDays,
    productionDays,
    highlights: product.highlights ?? base.highlights,
    gallery: images.length ? images : base.gallery,
    tabs: detailsHidden ? [] : tabs.length ? tabs : base.tabs,
    // Approval-gated: only approved (is_visible) reviews show — no seed fallback, so
    // nothing is public until the admin approves it (empty → "be the first").
    reviews,
    // Configurator groups: DB-authored (products.configurator + global libraries)
    // when present, else the in-repo seed template (zero change until authored).
    groups: dbGroups ?? base.groups,
  };
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const { data: product, error } = await supabase
        .from('products')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();
      if (error) {
        console.error(`[product] products lookup failed for "${slug}": ${error.message}`);
        // fall through to seed (never break the page on a transient error)
      } else {
        // Configured + ok: trust the DB. A missing slug → null (notFound), not seed.
        return product ? await hydrateDetail(supabase, product) : null;
      }
    } catch (err) {
      console.error(`[product] detail load threw for "${slug}":`, err);
      // fall through to seed
    }
  }

  // Not configured (seed-only) or a query error → seed fallback.
  const explicit = getSeedProductDetail(slug);
  if (explicit) return explicit;
  const catalogProduct = seed.bestSellers.find((p) => p.slug === slug);
  if (catalogProduct) return buildDetailFromCatalog(catalogProduct);
  return null;
}

/** Published product slugs — for static params + the sitemap. DB when configured. */
export async function getDetailSlugs(): Promise<string[]> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      const { data, error } = await supabase.from('products').select('slug').eq('status', 'published');
      if (error) {
        console.error(`[product] slug list failed: ${error.message}`);
      } else if (data) {
        return data.map((r: Row) => r.slug);
      }
    } catch (err) {
      console.error('[product] slug list threw:', err);
    }
  }
  const explicit = Object.keys(productDetails);
  const catalog = seed.bestSellers.map((p) => p.slug);
  return Array.from(new Set([...explicit, ...catalog]));
}
