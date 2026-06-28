import { getSupabaseServer } from '@/lib/supabase/server';
import * as seed from '@/lib/data/seed';
import type {
  Announcement,
  BlogPost,
  Category,
  Collection,
  HeroSlide,
  InstagramPost,
  Product,
  ShopByLook,
  Testimonial,
  UgcPreview,
} from '@/lib/supabase/types';
import type { Block } from '@/lib/blocks/types';
import { DEFAULT_HOME_BLOCKS, coerceBlocks, blocksFromSections } from '@/lib/blocks/registry';

/**
 * Single data-access seam for the homepage.
 * Reads from Supabase when configured; otherwise (or on any error) falls back
 * to in-repo seed data so the site always renders + deploys. (CLAUDE.md §7)
 */

type Row = Record<string, any>;

async function fromSupabase<T>(
  table: string,
  map: (rows: Row[]) => T,
  fallback: T,
  build?: (q: any) => any,
): Promise<T> {
  const supabase = getSupabaseServer();
  // Not configured (no env / seed-only mode) → in-repo seed so the site renders.
  if (!supabase) return fallback;
  try {
    let query = supabase.from(table).select('*');
    if (build) query = build(query);
    const { data, error } = await query;
    // Real query error → safe seed fallback (never break the page), but log it.
    if (error) {
      console.error(`[home] supabase query failed for "${table}": ${error.message}`);
      return fallback;
    }
    // Configured + succeeded: trust the DB even when empty. An intentionally
    // empty table renders an empty section — it must NOT revert to stale seed.
    return map((data ?? []) as Row[]);
  } catch (err) {
    console.error(`[home] supabase query threw for "${table}":`, err);
    return fallback;
  }
}

/* Shared row → app-type mappers (used by the auto getters AND the by-ids lookups). */
function mapProduct(r: Row): Product {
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
function mapCategory(r: Row): Category {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    image: r.image_path,
    productCount: r.product_count ?? 0,
    position: r.position ?? 0,
  };
}
function mapCollection(r: Row): Collection {
  return { id: r.id, slug: r.slug, title: r.title, image: r.image_path };
}

/**
 * The home page composition as an ordered Block[] (Slice 7 — Homepage Builder).
 * Reads the singleton pages row kind='home': prefers content.blocks (the new model),
 * else converts the legacy content.sections registry, else the default composition —
 * so the storefront renders identically with or without a saved layout.
 */
export async function getHomeBlocks(): Promise<Block[]> {
  const supabase = getSupabaseServer();
  if (!supabase) return DEFAULT_HOME_BLOCKS;
  try {
    const { data, error } = await supabase
      .from('pages')
      .select('content')
      .eq('kind', 'home')
      .eq('status', 'published')
      .maybeSingle();
    if (error || !data) return DEFAULT_HOME_BLOCKS;
    const content = (data.content ?? {}) as Record<string, unknown>;
    const fromBlocks = coerceBlocks(content.blocks);
    if (fromBlocks.length) return fromBlocks;
    const fromSections = blocksFromSections(content.sections);
    if (fromSections.length) return fromSections;
    return DEFAULT_HOME_BLOCKS;
  } catch (err) {
    console.error('[home] getHomeBlocks threw:', err);
    return DEFAULT_HOME_BLOCKS;
  }
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  return fromSupabase(
    'hero_slides',
    (rows) =>
      rows.map((r) => ({
        id: r.id,
        image: r.image_path,
        headline: r.headline,
        subhead: r.subhead,
        ctaPrimary: r.cta_primary,
        ctaSecondary: r.cta_secondary ?? undefined,
      })),
    seed.heroSlides,
    (q) => q.order('position'),
  );
}

export async function getAnnouncements(): Promise<Announcement[]> {
  return fromSupabase(
    'announcements',
    (rows) => rows.map((r) => ({ id: r.id, text: r.text })),
    seed.announcements,
    (q) => q.order('position'),
  );
}

export async function getCategories(limit?: number): Promise<Category[]> {
  const rows = await fromSupabase(
    'categories',
    (rows) => rows.map(mapCategory),
    seed.categories,
    (q) => {
      const qq = q.eq('is_visible', true).order('position');
      return limit ? qq.limit(limit) : qq;
    },
  );
  return limit ? rows.slice(0, limit) : rows;
}

export async function getBestSellers(limit = 8): Promise<Product[]> {
  const rows = await fromSupabase(
    'products',
    (rows) => rows.map(mapProduct),
    seed.bestSellers,
    (q) => q.eq('is_best_seller', true).eq('status', 'published').limit(limit),
  );
  return rows.slice(0, limit);
}

export async function getCollections(limit?: number): Promise<Collection[]> {
  const rows = await fromSupabase(
    'collections',
    (rows) => rows.map(mapCollection),
    seed.collections,
    (q) => {
      const qq = q.order('position');
      return limit ? qq.limit(limit) : qq;
    },
  );
  return limit ? rows.slice(0, limit) : rows;
}

export async function getTestimonials(limit?: number): Promise<Testimonial[]> {
  const rows = await fromSupabase(
    'testimonials',
    (rows) =>
      rows.map((r) => ({ id: r.id, author: r.author, rating: r.rating, body: r.body })),
    seed.testimonials,
    (q) => {
      const qq = q.eq('is_visible', true).order('position');
      return limit ? qq.limit(limit) : qq;
    },
  );
  return limit ? rows.slice(0, limit) : rows;
}

export async function getBlogPosts(limit = 6): Promise<BlogPost[]> {
  const rows = await fromSupabase(
    'blog_posts',
    (rows) =>
      rows.map((r) => ({
        id: r.id,
        slug: r.slug,
        title: r.title,
        excerpt: r.excerpt,
        cover: r.cover_path ?? '', // nullable column → keep BlogPost.cover a string
        date: r.published_at,
      })),
    seed.blogPosts,
    (q) => q.eq('status', 'published').order('published_at', { ascending: false }).limit(limit),
  );
  return rows.slice(0, limit);
}

export async function getInstagramPosts(limit = 9): Promise<InstagramPost[]> {
  const rows = await fromSupabase(
    'instagram_posts',
    (rows) => rows.map((r) => ({ id: r.id, image: r.image_path, href: r.href })),
    seed.instagramPosts,
    (q) => q.order('position').limit(limit),
  );
  return rows.slice(0, limit);
}

export async function getShopByLook(): Promise<ShopByLook[]> {
  // Seed-driven in Phase 1 (hotspot editor ships with the admin phase).
  return seed.shopByLook;
}

export async function getUgcPreviews(limit = 6): Promise<UgcPreview[]> {
  const rows = await fromSupabase(
    'ugc_posts',
    (rows) =>
      rows.map((r) => ({ id: r.id, image: r.image_path, author: r.author, rating: r.rating })),
    seed.ugcPreviews,
    (q) => q.eq('is_visible', true).order('position').limit(limit),
  );
  return rows.slice(0, limit);
}

/* ── Manual selection (Visual Builder source='manual') + Shop-by-Look hotspots ──
 * Each preserves the caller's id order and drops missing ids. In seed-only mode the
 * fallback pool is the seed set (so Shop-by-Look hotspots still resolve). */

/** Lookup PUBLISHED products by id (manual product blocks + Shop-by-Look hotspots). */
export async function getProductsByIds(ids: string[]): Promise<Product[]> {
  if (!ids.length) return [];
  const pool = await fromSupabase(
    'products',
    (rows) => rows.map(mapProduct),
    seed.bestSellers,
    (q) => q.in('id', ids).eq('status', 'published'),
  );
  const byId = new Map(pool.map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter(Boolean) as Product[];
}

/** Lookup categories by id (manual Featured-Categories block). */
export async function getCategoriesByIds(ids: string[]): Promise<Category[]> {
  if (!ids.length) return [];
  const pool = await fromSupabase(
    'categories',
    (rows) => rows.map(mapCategory),
    seed.categories,
    (q) => q.in('id', ids),
  );
  const byId = new Map(pool.map((c) => [c.id, c]));
  return ids.map((id) => byId.get(id)).filter(Boolean) as Category[];
}

/** Lookup collections by id (manual Featured-Collections block). */
export async function getCollectionsByIds(ids: string[]): Promise<Collection[]> {
  if (!ids.length) return [];
  const pool = await fromSupabase(
    'collections',
    (rows) => rows.map(mapCollection),
    seed.collections,
    (q) => q.in('id', ids),
  );
  const byId = new Map(pool.map((c) => [c.id, c]));
  return ids.map((id) => byId.get(id)).filter(Boolean) as Collection[];
}
