import { getSupabaseServer } from '@/lib/supabase/server';
import * as seed from '@/lib/data/seed';
import { resolveDiscount } from '@/lib/utils';
import type { Category, Product } from '@/lib/supabase/types';

export type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'newest' | 'best_selling';
export type PromoFilter = 'sale' | 'best' | '';

export interface CatalogParams {
  sort: SortOption;
  q: string;
  promo: PromoFilter;
  minPrice: number;
  maxPrice: number;
  page: number;
  limit: number;
}

export interface CatalogResult {
  products: Product[];
  total: number;
  category: Category | null;
}

function mapProduct(r: Record<string, any>): Product {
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

function mapCategory(r: Record<string, any>): Category {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    image: r.image_path,
    productCount: r.product_count ?? 0,
    position: r.position ?? 0,
  };
}

function sortProducts(products: Product[], sort: SortOption): Product[] {
  const arr = [...products];
  switch (sort) {
    case 'price_asc':
      return arr.sort((a, b) => a.basePrice - b.basePrice);
    case 'price_desc':
      return arr.sort((a, b) => b.basePrice - a.basePrice);
    case 'best_selling':
      return arr.sort((a, b) => b.reviewCount - a.reviewCount);
    default:
      return arr;
  }
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = getSupabaseServer();
  if (!supabase) {
    return seed.categories.find((c) => c.slug === slug) ?? null;
  }
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .eq('is_visible', true)
      .single();
    if (error || !data) return seed.categories.find((c) => c.slug === slug) ?? null;
    return mapCategory(data);
  } catch {
    return seed.categories.find((c) => c.slug === slug) ?? null;
  }
}

export async function getProductsCatalog(
  categorySlug: string | null,
  params: CatalogParams,
): Promise<CatalogResult> {
  const { sort, q, promo, minPrice, maxPrice, page, limit } = params;
  const supabase = getSupabaseServer();

  let category: Category | null = null;
  if (categorySlug) {
    category = await getCategoryBySlug(categorySlug);
  }

  // ── Supabase path ──────────────────────────────────────────
  if (supabase) {
    try {
      let query = supabase
        .from('products')
        .select('*', { count: 'exact' })
        .eq('status', 'published');

      if (q) query = query.ilike('name->>he', `%${q}%`);
      // "On sale" = a positive discount of EITHER type. Mirror resolveDiscount's
      // legacy fallback (value>0 OR value-null-but-legacy-pct>0) so the filter can
      // never disagree with the price/badge the storefront renders for a row.
      if (promo === 'sale') {
        query = query.or('discount_value.gt.0,and(discount_value.is.null,discount_pct.gt.0)');
      }
      if (promo === 'best') query = query.eq('is_best_seller', true);
      if (minPrice > 0) query = query.gte('base_price', minPrice);
      if (maxPrice < 99999) query = query.lte('base_price', maxPrice);

      if (categorySlug && category) {
        // join via product_categories
        const { data: catProducts } = await supabase
          .from('product_categories')
          .select('product_id')
          .eq('category_id', category.id);
        const ids = (catProducts ?? []).map((r: any) => r.product_id);
        if (ids.length === 0) return { products: [], total: 0, category };
        query = query.in('id', ids);
      }

      switch (sort) {
        case 'price_asc': query = query.order('base_price', { ascending: true }); break;
        case 'price_desc': query = query.order('base_price', { ascending: false }); break;
        case 'best_selling': query = query.order('review_count', { ascending: false }); break;
        case 'newest': query = query.order('created_at', { ascending: false }); break;
        default: query = query.order('is_best_seller', { ascending: false }); break;
      }

      const offset = (page - 1) * limit;
      query = query.range(offset, offset + limit - 1);

      const { data, count, error } = await query;
      if (!error && data) {
        return {
          products: data.map(mapProduct),
          total: count ?? 0,
          category,
        };
      }
    } catch { /* fall through to seed */ }
  }

  // ── Seed fallback ──────────────────────────────────────────
  let products = [...seed.bestSellers];
  if (q) {
    const lq = q.toLowerCase();
    products = products.filter(
      (p) => p.name.he.toLowerCase().includes(lq) || p.name.en.toLowerCase().includes(lq),
    );
  }
  if (promo === 'sale') products = products.filter((p) => resolveDiscount(p));
  if (promo === 'best') products = products.filter((p) => p.isBestSeller);
  if (minPrice > 0) products = products.filter((p) => p.basePrice >= minPrice);
  if (maxPrice < 99999) products = products.filter((p) => p.basePrice <= maxPrice);

  products = sortProducts(products, sort);
  const total = products.length;
  const offset = (page - 1) * limit;
  products = products.slice(offset, offset + limit);

  return { products, total, category };
}

/**
 * Products for the cart "you might also like" strip.
 *
 * Sourced from Postgres (published products, best-sellers first) with the same
 * seed fallback as every other seam — so the cart never diverges from the
 * catalog source of truth. Kept as its OWN seam (not the homepage best-sellers)
 * so future curation — a per-product `product_cross_sells` relation, "frequently
 * bought together", etc. — can evolve here without touching the homepage.
 */
export async function getCrossSellProducts(limit = 4): Promise<Product[]> {
  const supabase = getSupabaseServer();
  if (!supabase) return seed.bestSellers.slice(0, limit);
  try {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('status', 'published')
      .order('is_best_seller', { ascending: false })
      .order('review_count', { ascending: false })
      .limit(limit);
    if (error || !data) return seed.bestSellers.slice(0, limit);
    return data.map(mapProduct);
  } catch {
    return seed.bestSellers.slice(0, limit);
  }
}

export async function getAllCategories(): Promise<Category[]> {
  const supabase = getSupabaseServer();
  if (!supabase) return seed.categories;
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('is_visible', true)
      .order('position');
    if (error || !data) return seed.categories;
    return data.map(mapCategory);
  } catch {
    return seed.categories;
  }
}
