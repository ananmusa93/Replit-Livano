import * as pages from '@/lib/data/pages';
import * as seed from '@/lib/data/seed';
import type { BlogPost } from '@/lib/supabase/types';

/**
 * Data-access seam for the secondary (content) pages. Seed-driven now; swap the
 * bodies for a Supabase-backed source later without changing the page components.
 * Async to match the rest of the server layer + a future remote source.
 */

export async function getAboutPage() {
  return pages.aboutData;
}
export async function getFaqPage() {
  return pages.faqData;
}
export async function getContactPage() {
  return pages.contactData;
}
export async function getLegalPage(slug: string) {
  return pages.legalPages[slug] ?? null;
}
export function legalSlugs(): string[] {
  return Object.keys(pages.legalPages);
}

export async function getBlogMeta() {
  return pages.blogMeta;
}
export async function getBlogList(): Promise<BlogPost[]> {
  return seed.blogPosts;
}

export type BlogPostDetail = BlogPost & pages.BlogArticleBody;
export async function getBlogPost(slug: string): Promise<BlogPostDetail | null> {
  const post = seed.blogPosts.find((p) => p.slug === slug);
  const article = pages.blogArticles[slug];
  if (!post || !article) return null;
  return { ...post, ...article };
}
export async function getRelatedPosts(slug: string, limit = 3): Promise<BlogPost[]> {
  return seed.blogPosts.filter((p) => p.slug !== slug).slice(0, limit);
}
