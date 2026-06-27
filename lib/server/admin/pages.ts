import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { cleanRow, type DbRowDraft, type DbValue } from '@/lib/server/admin/crud-factory';
import { syncEntityUsages } from '@/lib/server/media';
import type { LocalizedText } from '@/lib/utils';
import * as seed from '@/lib/data/pages';
import { PAGE_DEFS, PAGE_SLUGS, getPageDef, type PageDef } from '@/lib/config/admin-pages';

/**
 * Admin data layer for the content `pages` (About / FAQ / Contact / legal / blog index).
 *
 * BESPOKE (not createCrud): these are SINGLETONS keyed by `slug`, and the factory only
 * upserts by PK `id`. We read-then-write by slug here, reusing the shared safety pieces:
 * cleanRow (the NOT NULL DEFAULT omit rule), syncEntityUsages (media registry), and the
 * author/published_at stamping — so behaviour matches the rest of the admin.
 *
 * THE WRITE CONTRACT (must match what lib/server/pages.ts READS, or the storefront
 * silently falls back to seed):
 *   title  ← hero.title        (jsonb NOT NULL column)
 *   excerpt← hero.intro        (nullable jsonb column)
 *   banner_path ← hero.image   (nullable text column)
 *   seo    ← { metaTitle, metaDescription, ogImage }   (jsonb NOT NULL DEFAULT '{}')
 *   content← page-type keys (jsonb): about={story,values,whyChoose,cta} · faq={categories}
 *            · contact={subjects,hours} · legal={sections,updated,support} · blog={categories,newsletter}
 *   status must be 'published' for the storefront to read the row (else seed fallback).
 *
 * Authorization is enforced in the Server Action (pages.manage); this runs on the
 * service-role client (RLS bypass). These are SYSTEM pages → edit-only (no create/delete).
 */

export type PageStatus = 'draft' | 'published' | 'archived';

const EMPTY: LocalizedText = { he: '', en: '' };

export interface PageSeoFields {
  metaTitle: LocalizedText;
  metaDescription: LocalizedText;
  ogImage: string;
}

/** The shape the editor loads (DB row, or the seed when no row exists yet). */
export interface AdminPage {
  slug: string;
  kind: string;
  title: LocalizedText; // hero.title
  intro: LocalizedText; // hero.intro
  bannerPath: string; // hero.image
  content: Record<string, unknown>; // per-kind keys (raw — unknown keys preserved on save)
  seo: PageSeoFields;
  noindex: boolean;
  status: PageStatus;
  publishedAt: string;
  updatedAt: string;
}

export interface SavePageInput {
  slug: string;
  title: LocalizedText;
  intro?: LocalizedText;
  bannerPath?: string;
  content: Record<string, unknown>;
  seo?: { metaTitle?: LocalizedText; metaDescription?: LocalizedText; ogImage?: string };
  noindex?: boolean;
  status: PageStatus;
}

/* ── helpers ────────────────────────────────────────────────────────────── */

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...EMPTY };
}

function hasText(v: LocalizedText | undefined): boolean {
  return !!v && (!!v.he?.trim() || !!v.en?.trim());
}

/** Empty-on-both-locales bilingual → null (so an absent intro stays absent). */
function bilingualOrNull(v: LocalizedText | undefined): LocalizedText | null {
  return hasText(v) ? (v as LocalizedText) : null;
}

function normalizeStatus(v: unknown): PageStatus {
  return v === 'published' ? 'published' : v === 'archived' ? 'archived' : 'draft';
}

function friendlyError(error: { code?: string; message?: string } | null): string {
  if (!error) return 'Could not save the page.';
  if (error.code === '23505') return 'A page with this slug already exists.';
  if (error.code === '23514') return 'A value failed a database constraint.';
  return error.message || 'Could not save the page.';
}

/** Merge the editor's SEO subset onto the row's existing seo jsonb (preserve other keys). */
function mergeSeo(existing: unknown, input?: SavePageInput['seo']): Record<string, unknown> {
  const out: Record<string, unknown> =
    existing && typeof existing === 'object' ? { ...(existing as Record<string, unknown>) } : {};
  if (hasText(input?.metaTitle)) out.metaTitle = input!.metaTitle;
  else delete out.metaTitle;
  if (hasText(input?.metaDescription)) out.metaDescription = input!.metaDescription;
  else delete out.metaDescription;
  const og = input?.ogImage?.trim();
  if (og) out.ogImage = og;
  else delete out.ogImage;
  return out;
}

/** The seed object's hero/seo/content for a page (the current live content with no DB row). */
function seedFor(def: PageDef): { hero: seed.PageHeroData; seo: seed.PageSEO; content: Record<string, unknown> } | null {
  switch (def.contentKind) {
    case 'about':
      return {
        hero: seed.aboutData.hero,
        seo: seed.aboutData.seo,
        content: {
          story: seed.aboutData.story,
          values: seed.aboutData.values,
          whyChoose: seed.aboutData.whyChoose,
          cta: seed.aboutData.cta,
        },
      };
    case 'faq':
      return { hero: seed.faqData.hero, seo: seed.faqData.seo, content: { categories: seed.faqData.categories } };
    case 'contact':
      return {
        hero: seed.contactData.hero,
        seo: seed.contactData.seo,
        content: { subjects: seed.contactData.subjects, hours: seed.contactData.hours },
      };
    case 'legal': {
      const lp = seed.legalPages[def.slug];
      if (!lp) return null;
      return { hero: lp.hero, seo: lp.seo, content: { sections: lp.sections, updated: lp.updated, support: lp.support } };
    }
    case 'blogMeta':
      return {
        hero: seed.blogMeta.hero,
        seo: seed.blogMeta.seo,
        content: { categories: seed.blogMeta.categories, newsletter: seed.blogMeta.newsletter },
      };
  }
}

function rowToAdminPage(r: Record<string, any>): AdminPage {
  const s = (r.seo ?? {}) as Record<string, unknown>;
  return {
    slug: r.slug as string,
    kind: (r.kind as string) ?? 'static',
    title: asLocalized(r.title),
    intro: asLocalized(r.excerpt),
    bannerPath: (r.banner_path as string | null) ?? '',
    content: (r.content ?? {}) as Record<string, unknown>,
    seo: {
      metaTitle: asLocalized(s.metaTitle),
      metaDescription: asLocalized(s.metaDescription),
      ogImage: typeof s.ogImage === 'string' ? (s.ogImage as string) : '',
    },
    noindex: !!r.noindex,
    status: normalizeStatus(r.status),
    publishedAt: (r.published_at as string) ?? '',
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function seedToAdminPage(def: PageDef): AdminPage {
  const s = seedFor(def)!;
  return {
    slug: def.slug,
    kind: 'static',
    title: asLocalized(s.hero.title),
    intro: asLocalized(s.hero.intro),
    bannerPath: s.hero.image ?? '',
    content: s.content,
    seo: {
      metaTitle: asLocalized(s.seo.title),
      metaDescription: asLocalized(s.seo.description),
      ogImage: s.seo.ogImage ?? '',
    },
    noindex: false,
    status: 'published', // the seed IS the current live content
    publishedAt: '',
    updatedAt: '',
  };
}

/* ── reads ──────────────────────────────────────────────────────────────── */

/** Load a page for editing. DB row if present, else the seed (the current live content). */
export async function getPageForEdit(slug: string): Promise<AdminPage | null> {
  const def = getPageDef(slug);
  if (!def) return null;
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('pages').select('*').eq('slug', slug).maybeSingle();
  if (error) throw new Error(error.message || 'Could not load the page.');
  if (data) return rowToAdminPage(data as Record<string, any>);
  return seedToAdminPage(def);
}

export interface EditablePageRow extends PageDef {
  /** null = no DB row yet (seed-backed / default content). */
  status: PageStatus | null;
  updatedAt: string;
  noindex: boolean;
  hasRow: boolean;
}

/** Registry pages joined with their current DB status (for the list page). */
export async function listEditablePages(): Promise<EditablePageRow[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('pages')
    .select('slug, status, updated_at, noindex')
    .in('slug', PAGE_SLUGS);
  if (error) console.error(`[admin/pages] list failed: ${error.message}`);
  const bySlug = new Map((data ?? []).map((r: Record<string, any>) => [r.slug as string, r]));
  return PAGE_DEFS.map((def) => {
    const r = bySlug.get(def.slug);
    return {
      ...def,
      status: r ? normalizeStatus(r.status) : null,
      updatedAt: (r?.updated_at as string) ?? '',
      noindex: !!r?.noindex,
      hasRow: !!r,
    };
  });
}

/* ── write (upsert by slug) ───────────────────────────────────────────────── */

export async function savePage(input: SavePageInput, actorId?: string): Promise<{ id: string }> {
  const admin = getSupabaseAdmin();

  const { data: existing } = await admin
    .from('pages')
    .select('id, published_at, seo')
    .eq('slug', input.slug)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  const seo = mergeSeo(existing?.seo, input.seo);
  const publishedAt =
    input.status === 'published'
      ? (existing?.published_at as string | null) ?? nowIso
      : (existing?.published_at as string | null) ?? null;

  const draft: DbRowDraft = {
    slug: input.slug,
    title: input.title, // jsonb NOT NULL (always provided)
    excerpt: bilingualOrNull(input.intro),
    banner_path: input.bannerPath?.trim() ? input.bannerPath.trim() : null,
    content: (input.content ?? {}) as Record<string, unknown>,
    seo, // jsonb NOT NULL DEFAULT '{}'
    noindex: !!input.noindex,
    status: input.status,
    published_at: publishedAt,
  };
  const row = cleanRow(draft, ['seo']);

  let id: string;
  if (existing?.id) {
    row.updated_by = (actorId ?? null) as DbValue;
    const { error } = await admin.from('pages').update(row).eq('id', existing.id as string);
    if (error) throw new Error(friendlyError(error));
    id = existing.id as string;
  } else {
    row.created_by = (actorId ?? null) as DbValue;
    row.updated_by = (actorId ?? null) as DbValue;
    const { data, error } = await admin.from('pages').insert(row).select('id').single();
    if (error || !data) throw new Error(friendlyError(error));
    id = (data as { id: string }).id;
  }

  await syncEntityUsages('pages', id, [
    { field: 'banner_path', paths: input.bannerPath?.trim() ? [input.bannerPath.trim()] : [] },
    { field: 'seo.ogImage', paths: input.seo?.ogImage?.trim() ? [input.seo.ogImage.trim()] : [] },
  ]);

  return { id };
}
