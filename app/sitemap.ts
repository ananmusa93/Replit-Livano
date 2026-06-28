import type { MetadataRoute } from 'next';
import { getDetailSlugs } from '@/lib/server/product';
import { getBlogList, legalSlugs, getNoindexSlugs, getNoindexBlogSlugs } from '@/lib/server/pages';
import { getAllCategories } from '@/lib/server/catalog';
import { getLandingSlugs } from '@/lib/server/landing';

type Freq = MetadataRoute.Sitemap[number]['changeFrequency'];

/**
 * Full bilingual sitemap. Every indexable route is emitted in BOTH locales
 * (he at `/`, en at `/en`) with reciprocal hreflang `alternates.languages`.
 *
 * Data comes through the same DB-backed seams the pages use, so the sitemap
 * lists DB content when Supabase is configured and the in-repo seed otherwise
 * (local/preview) — it always reflects what the storefront actually renders.
 * Non-indexable utility routes (cart/checkout/wishlist/order-confirmation) and
 * any page flagged `noindex` in the `pages` table are excluded.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const now = new Date();

  /** One indexable path → its he + en entries with reciprocal hreflang. */
  const localized = (
    path: string,
    changeFrequency: Freq,
    priority: number,
  ): MetadataRoute.Sitemap => {
    const heUrl = path ? `${base}/${path}` : base;
    const enUrl = path ? `${base}/en/${path}` : `${base}/en`;
    const languages = { he: heUrl, en: enUrl };
    return [
      { url: heUrl, lastModified: now, changeFrequency, priority, alternates: { languages } },
      { url: enUrl, lastModified: now, changeFrequency, priority, alternates: { languages } },
    ];
  };

  // Dynamic slugs (each seam falls back to seed on no-env / error).
  const [productSlugs, blogPosts, categories, landingSlugs, noindex, noindexBlog] = await Promise.all([
    getDetailSlugs(),
    getBlogList(),
    getAllCategories(),
    getLandingSlugs(),
    getNoindexSlugs(),
    getNoindexBlogSlugs(),
  ]);
  const hidden = new Set(noindex);
  const hiddenBlog = new Set(noindexBlog);

  const entries: MetadataRoute.Sitemap = [];

  // Top-level indexable routes.
  entries.push(...localized('', 'weekly', 1));
  entries.push(...localized('shop', 'daily', 0.9));

  // Static content pages (system singletons) — skip any flagged noindex.
  if (!hidden.has('blog')) entries.push(...localized('blog', 'weekly', 0.6));
  for (const slug of ['about', 'faq', 'contact']) {
    if (!hidden.has(slug)) entries.push(...localized(slug, 'monthly', 0.5));
  }
  for (const slug of legalSlugs()) {
    if (!hidden.has(slug)) entries.push(...localized(slug, 'yearly', 0.3));
  }

  // Catalog.
  for (const slug of productSlugs) entries.push(...localized(`product/${slug}`, 'weekly', 0.8));
  for (const c of categories) entries.push(...localized(`shop/${c.slug}`, 'weekly', 0.7));

  // Blog posts — skip any flagged noindex in the admin.
  for (const post of blogPosts) {
    if (!hiddenBlog.has(post.slug)) entries.push(...localized(`blog/${post.slug}`, 'monthly', 0.6));
  }

  // Landing pages (published, non-noindex — filtered in getLandingSlugs).
  for (const slug of landingSlugs) entries.push(...localized(`lp/${slug}`, 'monthly', 0.5));

  return entries;
}
