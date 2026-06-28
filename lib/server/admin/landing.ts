import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { cleanRow, type DbRowDraft, type DbValue } from '@/lib/server/admin/crud-factory';
import { syncEntityUsages } from '@/lib/server/media';
import { serializeBlocks, collectImagePaths } from '@/lib/server/admin/home';
import { coerceBlocks } from '@/lib/blocks/registry';
import type { Block } from '@/lib/blocks/types';
import type { LocalizedText } from '@/lib/utils';
import type { PageStatus } from '@/lib/server/admin/pages';

/**
 * Admin data layer for LANDING pages (Slice 7 Phase C) — the Visual Builder's second
 * instance type. A landing page is a `pages` row kind='landing' carrying the same
 * content.blocks model as the home page; the SAME builder + BlockRenderer drive it
 * (no engine redesign). Unlike home (singleton, always-live), landing pages are
 * user-created and have a draft/published lifecycle.
 *
 * Authorization is enforced in the Server Actions (content.manage); service-role client.
 */

const KIND = 'landing';
const EMPTY: LocalizedText = { he: '', en: '' };

export interface LandingListRow {
  id: string;
  slug: string;
  title: LocalizedText;
  status: PageStatus;
  updatedAt: string;
}
export interface LandingForEdit {
  id: string;
  slug: string;
  title: LocalizedText;
  blocks: Block[];
  status: PageStatus;
  updatedAt: string;
}

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...EMPTY };
}
function normStatus(v: unknown): PageStatus {
  return v === 'published' ? 'published' : v === 'archived' ? 'archived' : 'draft';
}

export async function listLandingPages(): Promise<LandingListRow[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('pages')
    .select('id, slug, title, status, updated_at')
    .eq('kind', KIND)
    .order('updated_at', { ascending: false });
  if (error) console.error(`[admin/landing] list failed: ${error.message}`);
  return (data ?? []).map((r: Record<string, any>) => ({
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    title: asLocalized(r.title),
    status: normStatus(r.status),
    updatedAt: (r.updated_at as string) ?? '',
  }));
}

export async function getLandingForEdit(id: string): Promise<LandingForEdit | null> {
  const admin = getSupabaseAdmin();
  const { data } = await admin
    .from('pages')
    .select('id, slug, title, content, status, updated_at')
    .eq('id', id)
    .eq('kind', KIND)
    .maybeSingle();
  if (!data) return null;
  const content = (data.content ?? {}) as Record<string, unknown>;
  return {
    id: data.id as string,
    slug: (data.slug as string) ?? '',
    title: asLocalized(data.title),
    blocks: coerceBlocks(content.blocks),
    status: normStatus(data.status),
    updatedAt: (data.updated_at as string) ?? '',
  };
}

export async function createLandingPage(input: { title: LocalizedText; slug: string }, actorId?: string): Promise<{ id: string }> {
  const admin = getSupabaseAdmin();
  const row = cleanRow(
    {
      kind: KIND,
      slug: input.slug.trim(),
      title: input.title,
      content: { blocks: [] },
      status: 'draft',
      created_by: (actorId ?? null) as DbValue,
      updated_by: (actorId ?? null) as DbValue,
    } as DbRowDraft,
    ['seo'],
  );
  const { data, error } = await admin.from('pages').insert(row).select('id').single();
  if (error || !data) {
    if (error?.code === '23505') throw new Error('A page with this slug already exists.');
    throw new Error(error?.message || 'Could not create the landing page.');
  }
  return { id: (data as { id: string }).id };
}

export async function saveLanding(id: string, input: { blocks: Block[]; status: PageStatus }, actorId?: string): Promise<{ id: string }> {
  const admin = getSupabaseAdmin();
  const { data: existing } = await admin
    .from('pages')
    .select('content, published_at')
    .eq('id', id)
    .eq('kind', KIND)
    .maybeSingle();
  if (!existing) throw new Error('Landing page not found.');
  const nowIso = new Date().toISOString();
  const prev = (existing.content ?? {}) as Record<string, unknown>;
  const content = { ...prev, blocks: serializeBlocks(input.blocks) };
  const publishedAt =
    input.status === 'published'
      ? (existing.published_at as string | null) ?? nowIso
      : (existing.published_at as string | null) ?? null;
  const row = cleanRow(
    { content, status: input.status, published_at: publishedAt, updated_by: (actorId ?? null) as DbValue } as DbRowDraft,
    [],
  );
  const { error } = await admin.from('pages').update(row).eq('id', id);
  if (error) throw new Error(error.message || 'Could not save the landing page.');
  await syncEntityUsages('pages', id, [{ field: 'blocks.images', paths: collectImagePaths(input.blocks) }]);
  return { id };
}

export async function deleteLandingPage(id: string): Promise<void> {
  const admin = getSupabaseAdmin();
  // Delete the row first (kind-scoped) and confirm it WAS a landing page, so a wrong-kind
  // id can never silently wipe another page's media registry (media_usages has no kind).
  const { data, error } = await admin.from('pages').delete().eq('id', id).eq('kind', KIND).select('id');
  if (error) throw new Error(error.message || 'Could not delete the landing page.');
  if (!data || !data.length) throw new Error('Landing page not found.');
  await admin.from('media_usages').delete().eq('entity_table', 'pages').eq('entity_id', id);
}
