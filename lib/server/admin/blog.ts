import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createCrud, type DbRowDraft } from '@/lib/server/admin/crud-factory';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Blog data layer (Slice 5) — built on {@link createCrud}. Single-table entity
 * (`blog_posts`); the storefront reads the same columns via lib/server/pages.ts, so
 * the admin write side just makes them editable. `body` is a list of bilingual
 * paragraphs (LocalizedText[]) — the shape the storefront article renderer expects.
 *
 * Authorization is enforced in the Server Actions (content.manage — the content /
 * merchandising capability); the factory runs through the service-role client.
 */

const empty: LocalizedText = { he: '', en: '' };

export type BlogStatus = 'draft' | 'published' | 'archived';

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

function normalizeStatus(v: unknown): BlogStatus {
  return v === 'published' ? 'published' : v === 'archived' ? 'archived' : 'draft';
}

function seoObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
}

function seoOgPaths(seo: Record<string, unknown> | undefined): string[] {
  const og = seo?.ogImage;
  return typeof og === 'string' && og.trim() ? [og.trim()] : [];
}

export interface AdminBlogPost {
  id: string;
  slug: string;
  title: LocalizedText;
  excerpt: LocalizedText;
  body: LocalizedText[];
  category: LocalizedText;
  readMinutes: number | null;
  coverPath: string;
  bannerPath: string;
  status: BlogStatus;
  publishedAt: string;
  seo: Record<string, unknown>;
  noindex: boolean;
  updatedAt: string;
}

export interface SaveBlogPostInput {
  id?: string;
  slug: string;
  title: LocalizedText;
  excerpt?: LocalizedText;
  body?: LocalizedText[];
  category?: LocalizedText;
  readMinutes?: number | null;
  coverPath?: string;
  bannerPath?: string;
  status: BlogStatus;
  publishedAt?: string | null;
  seo?: Record<string, unknown>;
  noindex?: boolean;
}

function fromRow(r: Record<string, any>): AdminBlogPost {
  return {
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    title: asLocalized(r.title),
    excerpt: asLocalized(r.excerpt),
    body: asLocalizedList(r.body),
    category: asLocalized(r.category),
    readMinutes: r.read_minutes != null ? Number(r.read_minutes) : null,
    coverPath: (r.cover_path as string | null) ?? '',
    bannerPath: (r.banner_path as string | null) ?? '',
    status: normalizeStatus(r.status),
    publishedAt: (r.published_at as string) ?? '',
    seo: seoObj(r.seo),
    noindex: !!r.noindex,
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function toRow(input: SaveBlogPostInput): DbRowDraft {
  return {
    slug: input.slug.trim(),
    title: input.title, // jsonb NOT NULL (always provided)
    excerpt: input.excerpt ?? null,
    body: input.body ?? [],
    category: input.category ?? null,
    read_minutes: input.readMinutes ?? null,
    cover_path: input.coverPath?.trim() ? input.coverPath.trim() : null,
    banner_path: input.bannerPath?.trim() ? input.bannerPath.trim() : null,
    status: input.status,
    // published_at is NOT NULL DEFAULT now(): omit (undefined) when blank so the DB
    // default applies on create / the existing value is kept on update.
    published_at: input.publishedAt?.trim() ? input.publishedAt.trim() : undefined,
    seo: input.seo ?? {}, // jsonb NOT NULL DEFAULT '{}'
    noindex: !!input.noindex,
  };
}

const LIST_COLUMNS =
  'id, slug, title, excerpt, category, read_minutes, cover_path, banner_path, status, published_at, seo, noindex, updated_at';

const crud = createCrud<AdminBlogPost, SaveBlogPostInput>({
  table: 'blog_posts',
  listColumns: LIST_COLUMNS,
  order: { column: 'published_at', ascending: false },
  searchColumns: ['title->>he', 'title->>en', 'slug'],
  statusColumn: 'status',
  defaultedColumns: ['seo'],
  authorColumns: { created: 'created_by', updated: 'updated_by' },
  fromRow,
  toRow,
  mediaUsages: (input) => [
    { field: 'cover_path', paths: input.coverPath?.trim() ? [input.coverPath.trim()] : [] },
    { field: 'banner_path', paths: input.bannerPath?.trim() ? [input.bannerPath.trim()] : [] },
    { field: 'seo.ogImage', paths: seoOgPaths(input.seo) },
  ],
});

export const listBlogPosts = crud.list;
export const getBlogPostForEdit = crud.getById;
export const saveBlogPost = crud.save;
export const deleteBlogPost = crud.remove;

/* ── Duplicate + bulk ───────────────────────────────────────────────────── */

function withCopySuffix(title: LocalizedText): LocalizedText {
  return { he: title.he ? `${title.he} (نسخة)` : '', en: `${title.en || 'Post'} (copy)` };
}

async function uniqueSlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? `${base}-copy` : `${base}-copy-${i + 1}`;
    const { data } = await admin.from('blog_posts').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-copy-${Date.now()}`;
}

export async function duplicateBlogPost(id: string, actorId?: string): Promise<{ id: string }> {
  const src = await crud.getById(id);
  if (!src) throw new Error('Post not found.');
  const slug = await uniqueSlug(src.slug || 'post');
  return crud.save(
    {
      slug,
      title: withCopySuffix(src.title),
      excerpt: src.excerpt,
      body: src.body,
      category: src.category,
      readMinutes: src.readMinutes,
      coverPath: src.coverPath,
      bannerPath: src.bannerPath,
      status: 'draft', // a fresh copy starts unpublished
      seo: src.seo,
      noindex: src.noindex,
    },
    actorId,
  );
}

export async function bulkSetBlogStatus(ids: string[], status: BlogStatus, actorId?: string): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  const { error, count } = await admin
    .from('blog_posts')
    .update({ status, updated_by: actorId ?? null }, { count: 'exact' })
    .in('id', ids);
  if (error) throw new Error(error.message || 'Could not update the selected posts.');
  return count ?? 0;
}

export async function bulkDeleteBlogPosts(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  await admin.from('media_usages').delete().eq('entity_table', 'blog_posts').in('entity_id', ids);
  const { data, error } = await admin.from('blog_posts').delete().in('id', ids).select('id');
  if (error) throw new Error(error.message || 'Could not delete the selected posts.');
  return data?.length ?? 0;
}
