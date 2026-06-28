import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { cleanRow, type DbRowDraft, type DbValue } from '@/lib/server/admin/crud-factory';
import { syncEntityUsages, type UsageField } from '@/lib/server/media';
import type { Block } from '@/lib/blocks/types';
import { DEFAULT_HOME_BLOCKS, coerceBlocks, blocksFromSections } from '@/lib/blocks/registry';
import type { PageStatus } from '@/lib/server/admin/pages';

/**
 * Admin data layer for the home page composition (Slice 7 — Visual Builder, Phase B).
 *
 * The home page is the singleton `pages` row kind='home'; its `content.blocks` jsonb is
 * the ordered block list the storefront renders (lib/server/home.ts getHomeBlocks). This
 * mirrors lib/server/admin/pages.ts (cleanRow + syncEntityUsages + author/published_at),
 * but keyed by kind='home' instead of slug. The engine is page-agnostic — a landing-page
 * variant keyed by slug reuses this verbatim.
 *
 * Authorization is enforced in the Server Action (content.manage); this runs on the
 * service-role client (RLS bypass).
 */

const HOME_KIND = 'home';
const IMAGE_KEYS = ['image', 'desktopImage', 'mobileImage', 'ogImage', 'cover', 'banner'];

export interface HomeForEdit {
  blocks: Block[];
  status: PageStatus;
  updatedAt: string;
}

export interface SaveHomeInput {
  blocks: Block[];
  status: PageStatus;
}

function normalizeStatus(v: unknown): PageStatus {
  return v === 'published' ? 'published' : v === 'archived' ? 'archived' : 'draft';
}

/** Load the home composition for the builder. DB row if present, else the default blocks. */
export async function getHomeForEdit(): Promise<HomeForEdit> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('pages')
    .select('content, status, updated_at')
    .eq('kind', HOME_KIND)
    .maybeSingle();
  if (error || !data) return { blocks: DEFAULT_HOME_BLOCKS, status: 'published', updatedAt: '' };
  const content = (data.content ?? {}) as Record<string, unknown>;
  let blocks = coerceBlocks(content.blocks);
  if (!blocks.length) blocks = blocksFromSections(content.sections);
  if (!blocks.length) blocks = DEFAULT_HOME_BLOCKS;
  return { blocks, status: normalizeStatus(data.status), updatedAt: (data.updated_at as string) ?? '' };
}

/** Sanitize the incoming blocks to the stored envelope (never trust the client shape). */
export function serializeBlocks(blocks: Block[]): Record<string, unknown>[] {
  return (blocks || []).filter(Boolean).map((b) => ({
    id: String(b.id),
    type: b.type,
    enabled: b.enabled !== false,
    settings: b.settings && typeof b.settings === 'object' ? b.settings : {},
  }));
}

/** Every image storage path referenced across all blocks (for the media usage registry). */
export function collectImagePaths(blocks: Block[]): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    const s = (b.settings || {}) as Record<string, unknown>;
    for (const k of IMAGE_KEYS) {
      const v = s[k];
      if (typeof v === 'string' && v.trim()) out.push(v.trim());
    }
  }
  return out;
}

export async function saveHome(input: SaveHomeInput, actorId?: string): Promise<{ id: string }> {
  const admin = getSupabaseAdmin();
  const { data: existing } = await admin
    .from('pages')
    .select('id, content, published_at')
    .eq('kind', HOME_KIND)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  const prevContent = (existing?.content ?? {}) as Record<string, unknown>;
  const content = { ...prevContent, blocks: serializeBlocks(input.blocks) };
  const publishedAt =
    input.status === 'published'
      ? (existing?.published_at as string | null) ?? nowIso
      : (existing?.published_at as string | null) ?? null;

  const draft: DbRowDraft = { content, status: input.status, published_at: publishedAt };
  const row = cleanRow(draft, []);

  let id: string;
  if (existing?.id) {
    row.updated_by = (actorId ?? null) as DbValue;
    const { error } = await admin.from('pages').update(row).eq('id', existing.id as string);
    if (error) throw new Error(error.message || 'Could not save the homepage.');
    id = existing.id as string;
  } else {
    // No home row yet (fresh DB) — create the singleton (one home enforced by a unique index).
    row.kind = HOME_KIND;
    row.slug = 'home';
    row.title = { he: 'הבית', en: 'Home' } as DbValue;
    row.is_system = true;
    row.created_by = (actorId ?? null) as DbValue;
    row.updated_by = (actorId ?? null) as DbValue;
    const { data, error } = await admin.from('pages').insert(row).select('id').single();
    if (error || !data) throw new Error(error?.message || 'Could not create the homepage.');
    id = (data as { id: string }).id;
  }

  const usages: UsageField[] = [{ field: 'blocks.images', paths: collectImagePaths(input.blocks) }];
  await syncEntityUsages('pages', id, usages);

  return { id };
}
