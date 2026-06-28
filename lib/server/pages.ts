import type { Metadata } from 'next';
import * as pages from '@/lib/data/pages';
import * as seed from '@/lib/data/seed';
import type { BlogPost } from '@/lib/supabase/types';
import type { PageSEO } from '@/lib/data/pages';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import type { LocalizedText } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { getSupabaseServer } from '@/lib/supabase/server';
import { draftMode } from 'next/headers';

/**
 * Whether Next.js Draft Mode is on (admin Preview). When true, the content/blog readers
 * resolve unpublished rows too. Reading draftMode() opts the calling route into dynamic
 * rendering — acceptable for the low-traffic content pages; the home/shop stay static
 * (getHomeBlocks does NOT read it). Exception-guarded for non-request contexts.
 */
function isDraftPreview(): boolean {
  try {
    return draftMode().isEnabled;
  } catch {
    return false;
  }
}

/**
 * Shared metadata builder for secondary pages: bilingual title/description,
 * LOCALE-AWARE canonical (he → /slug, en → /en/slug), hreflang map and OG.
 * `slug` is the path without a leading slash, e.g. 'about' or `blog/${s}`.
 */
export async function pageMetadata(seo: PageSEO, locale: Locale, slug: string): Promise<Metadata> {
  const canonical = locale === 'he' ? `/${slug}` : `/en/${slug}`;
  const noindex = await getPageNoindex(slug);
  return {
    title: pick(seo.title, locale),
    description: pick(seo.description, locale),
    // Honor the admin "Hide from search engines" toggle on the live (published) row.
    robots: noindex ? { index: false, follow: false } : undefined,
    alternates: { canonical, languages: { he: `/${slug}`, en: `/en/${slug}` } },
    openGraph: {
      title: pick(seo.title, locale),
      description: pick(seo.description, locale),
      type: 'website',
      images: seo.ogImage ? [imageUrl(seo.ogImage)] : undefined,
    },
  };
}

/**
 * Data-access seam for the secondary (content) pages.
 *
 * Both blog POSTS and the static-page CONTENT are DB-backed with a seed fallback.
 *
 * Two different fallback rules, on purpose:
 *  - Blog POSTS are a COLLECTION → "trust the DB even when empty" (an empty table
 *    renders an empty blog; a missing slug → null/notFound, never stale seed).
 *  - Static PAGES (about/faq/contact/legal + the blog index chrome) are required
 *    SYSTEM SINGLETONS whose routes always exist and whose getters are non-null →
 *    they fall back to seed when Supabase is absent OR the row is missing/errored,
 *    so the page always renders. `lib/data/pages.ts` is that bootstrap fallback;
 *    once the `pages` table is seeded/edited it is the source of truth.
 *
 * Storage model (migration 0003 `pages`): `title` ← hero.title, `excerpt` ←
 * hero.intro, `banner_path` ← hero.image, `seo` ← {metaTitle, metaDescription,
 * ogImage}, and the page-type-specific rest in `content` (jsonb). The reconstruct
 * helpers below rebuild each renderer shape from that row.
 */

const EMPTY: LocalizedText = { he: '', en: '' };

/** Read one published `pages` row by slug. Returns null when not configured,
 *  on a query error, or when the row is absent — callers then use seed. */
async function getPageRow(slug: string): Promise<Row | null> {
  const supabase = getSupabaseServer();
  if (!supabase) return null; // not configured (seed-only) → caller uses seed
  try {
    let query = supabase.from('pages').select('*').eq('slug', slug);
    if (!isDraftPreview()) query = query.eq('status', 'published');
    const { data, error } = await query.maybeSingle();
    if (error) {
      console.error(`[pages] pages row failed for "${slug}": ${error.message}`);
      return null;
    }
    return (data as Row) ?? null;
  } catch (err) {
    console.error(`[pages] pages row threw for "${slug}":`, err);
    return null;
  }
}

/** Row → integrated SEO (the `seo` jsonb; metaTitle falls back to the page title). */
function pageSeo(r: Row): PageSEO {
  const s = (r.seo ?? {}) as Record<string, any>;
  return {
    title: s.metaTitle ?? r.title ?? EMPTY,
    description: s.metaDescription ?? EMPTY,
    ogImage: s.ogImage ?? undefined,
  };
}

/** Row → page hero (title/intro/image from the first-class columns). */
function pageHero(r: Row): pages.PageHeroData {
  return {
    title: r.title ?? EMPTY,
    intro: r.excerpt ?? undefined,
    image: r.banner_path ?? undefined,
  };
}

export async function getAboutPage(): Promise<pages.AboutData> {
  const r = await getPageRow('about');
  if (!r) return pages.aboutData;
  const c = (r.content ?? {}) as Record<string, any>;
  return {
    seo: pageSeo(r),
    hero: pageHero(r),
    story: c.story ?? pages.aboutData.story,
    values: c.values ?? pages.aboutData.values,
    whyChoose: c.whyChoose ?? pages.aboutData.whyChoose,
    cta: c.cta ?? pages.aboutData.cta,
  };
}

export async function getFaqPage(): Promise<pages.FaqData> {
  const r = await getPageRow('faq');
  if (!r) return pages.faqData;
  const c = (r.content ?? {}) as Record<string, any>;
  return {
    seo: pageSeo(r),
    hero: pageHero(r),
    categories: c.categories ?? pages.faqData.categories,
  };
}

export async function getContactPage(): Promise<pages.ContactData> {
  const r = await getPageRow('contact');
  if (!r) return pages.contactData;
  const c = (r.content ?? {}) as Record<string, any>;
  return {
    seo: pageSeo(r),
    hero: pageHero(r),
    subjects: c.subjects ?? pages.contactData.subjects,
    hours: c.hours ?? pages.contactData.hours,
  };
}

export async function getLegalPage(slug: string): Promise<pages.LegalPageData | null> {
  const r = await getPageRow(slug);
  if (r) {
    const c = (r.content ?? {}) as Record<string, any>;
    return {
      slug: r.slug,
      seo: pageSeo(r),
      hero: pageHero(r),
      sections: c.sections ?? [],
      updated: c.updated ?? undefined,
      support: c.support ?? undefined,
    };
  }
  // Not configured / missing row → seed (system page must still render).
  return pages.legalPages[slug] ?? null;
}

export function legalSlugs(): string[] {
  return Object.keys(pages.legalPages);
}

/** Whether the live (published) `pages` row for this slug is flagged noindex. */
export async function getPageNoindex(slug: string): Promise<boolean> {
  const supabase = getSupabaseServer();
  if (!supabase) return false;
  try {
    const { data } = await supabase
      .from('pages')
      .select('noindex')
      .eq('slug', slug)
      .eq('status', 'published')
      .maybeSingle();
    return !!data?.noindex;
  } catch {
    return false;
  }
}

/**
 * Slugs explicitly flagged `noindex` in the `pages` table — excluded from the
 * sitemap. Returns [] when not configured or on error, so nothing is hidden in
 * seed-only mode (the static routes stay indexable by default).
 */
export async function getNoindexSlugs(): Promise<string[]> {
  const supabase = getSupabaseServer();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase.from('pages').select('slug').eq('noindex', true);
    if (error) {
      console.error(`[pages] noindex slug list failed: ${error.message}`);
      return [];
    }
    return (data ?? []).map((r) => r.slug as string);
  } catch (err) {
    console.error('[pages] noindex slug list threw:', err);
    return [];
  }
}

/** Published blog slugs flagged noindex — for the sitemap exclusion. */
export async function getNoindexBlogSlugs(): Promise<string[]> {
  const supabase = getSupabaseServer();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from('blog_posts')
      .select('slug')
      .eq('noindex', true)
      .eq('status', 'published');
    if (error) {
      console.error(`[pages] blog noindex slug list failed: ${error.message}`);
      return [];
    }
    return (data ?? []).map((r) => r.slug as string);
  } catch (err) {
    console.error('[pages] blog noindex slug list threw:', err);
    return [];
  }
}

export async function getBlogMeta(): Promise<typeof pages.blogMeta> {
  const r = await getPageRow('blog');
  if (!r) return pages.blogMeta;
  const c = (r.content ?? {}) as Record<string, any>;
  return {
    seo: pageSeo(r),
    hero: pageHero(r),
    categories: c.categories ?? pages.blogMeta.categories,
    newsletter: c.newsletter ?? pages.blogMeta.newsletter,
  };
}

/* ── Blog posts: DB-backed (blog_posts) with seed fallback ─────────────────
 * Mirrors lib/server/home.ts: reads from Supabase when configured; on no-env
 * or any query error, falls back to in-repo seed so the site always renders.
 * When configured, the DB is trusted even when empty (an empty table → an empty
 * blog, never stale seed). The card mapping matches home.ts `getBlogPosts`.   */

type Row = Record<string, any>;

async function fromSupabase<T>(
  table: string,
  map: (rows: Row[]) => T,
  fallback: T,
  build?: (q: any) => any,
): Promise<T> {
  const supabase = getSupabaseServer();
  if (!supabase) return fallback; // not configured (seed-only) → seed renders
  try {
    let query = supabase.from(table).select('*');
    if (build) query = build(query);
    const { data, error } = await query;
    if (error) {
      console.error(`[pages] supabase query failed for "${table}": ${error.message}`);
      return fallback;
    }
    return map((data ?? []) as Row[]);
  } catch (err) {
    console.error(`[pages] supabase query threw for "${table}":`, err);
    return fallback;
  }
}

/** DB row → blog card. (Same shape as home.ts `getBlogPosts`.) */
function mapBlogCard(r: Row): BlogPost {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt,
    cover: r.cover_path ?? '', // nullable column → keep BlogPost.cover a string
    date: r.published_at,
  };
}

/** DB row → full article (card fields + category/readMinutes/body). Defensive
 *  defaults so a partially-seeded row renders an empty article, never crashes. */
function mapBlogDetail(r: Row): BlogPostDetail {
  return {
    ...mapBlogCard(r),
    category: r.category ?? { he: '', en: '' },
    readMinutes: r.read_minutes ?? 0,
    body: (r.body ?? []) as pages.BlogArticleBody['body'],
    noindex: !!r.noindex,
  };
}

export async function getBlogList(): Promise<BlogPost[]> {
  return fromSupabase(
    'blog_posts',
    (rows) => rows.map(mapBlogCard),
    seed.blogPosts,
    (q) => q.eq('status', 'published').order('published_at', { ascending: false }),
  );
}

export type BlogPostDetail = BlogPost & pages.BlogArticleBody & { noindex: boolean };
export async function getBlogPost(slug: string): Promise<BlogPostDetail | null> {
  const supabase = getSupabaseServer();
  if (supabase) {
    try {
      let query = supabase.from('blog_posts').select('*').eq('slug', slug);
      if (!isDraftPreview()) query = query.eq('status', 'published');
      const { data, error } = await query.maybeSingle();
      if (error) {
        console.error(`[pages] blog_posts detail failed for "${slug}": ${error.message}`);
      } else {
        // Configured: trust the DB. A missing slug → null (→ notFound), not seed.
        return data ? mapBlogDetail(data as Row) : null;
      }
    } catch (err) {
      console.error(`[pages] blog_posts detail threw for "${slug}":`, err);
    }
  }
  // Not configured (or query error) → seed fallback (slug post + article body).
  const post = seed.blogPosts.find((p) => p.slug === slug);
  const article = pages.blogArticles[slug];
  if (!post || !article) return null;
  return { ...post, ...article, noindex: false };
}

export async function getRelatedPosts(slug: string, limit = 3): Promise<BlogPost[]> {
  return fromSupabase(
    'blog_posts',
    (rows) => rows.map(mapBlogCard),
    seed.blogPosts.filter((p) => p.slug !== slug).slice(0, limit),
    (q) =>
      q
        .eq('status', 'published')
        .neq('slug', slug)
        .order('published_at', { ascending: false })
        .limit(limit),
  );
}
