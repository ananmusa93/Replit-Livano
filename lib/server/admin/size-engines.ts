import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createCrud, type DbRowDraft } from '@/lib/server/admin/crud-factory';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Size Engines data layer (Configurator Engine, Layer-1 global library).
 * A reusable, independent dimension engine (Bed / Sofa / Dining …). The whole
 * SizeGroup structure (labels, widths, lengths, name-rules, allowOther) lives in
 * one `config` jsonb column — flat createCrud, no child tables — and hydrates
 * straight into the storefront SizeGroup shape at the Phase-2 cutover.
 */

const empty: LocalizedText = { he: '', en: '' };

export interface SizeWidth {
  cm: number;
  priceDelta: number;
  default: boolean;
}
export interface SizeLength {
  cm: number;
  priceDelta: number;
  default: boolean;
}
export interface SizeNameRule {
  maxWidthCm: number;
  label: LocalizedText;
}
export interface SizeEngineConfig {
  widthLabel: LocalizedText;
  lengthLabel: LocalizedText;
  selectedLabel: LocalizedText;
  widths: SizeWidth[];
  lengths: SizeLength[];
  nameRules: SizeNameRule[];
  allowOther: boolean;
}

export interface AdminSizeEngine {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  config: SizeEngineConfig;
  isActive: boolean;
  position: number;
  updatedAt: string;
}

export interface SaveSizeEngineInput {
  id?: string;
  slug: string;
  name: LocalizedText;
  description?: LocalizedText;
  config: SizeEngineConfig;
  isActive: boolean;
  position?: number;
}

function asLocalized(v: unknown): LocalizedText {
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return { he: typeof o.he === 'string' ? o.he : '', en: typeof o.en === 'string' ? o.en : '' };
  }
  return { ...empty };
}

function asWidths(v: unknown): SizeWidth[] {
  if (!Array.isArray(v)) return [];
  return v.map((w) => {
    const o = (w ?? {}) as Record<string, any>;
    return { cm: Number(o.cm ?? 0), priceDelta: Number(o.priceDelta ?? o.price_delta ?? 0), default: !!o.default };
  });
}
function asNameRules(v: unknown): SizeNameRule[] {
  if (!Array.isArray(v)) return [];
  return v.map((r) => {
    const o = (r ?? {}) as Record<string, any>;
    return { maxWidthCm: Number(o.maxWidthCm ?? 0), label: asLocalized(o.label) };
  });
}

function asConfig(v: unknown): SizeEngineConfig {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, any>;
  return {
    widthLabel: asLocalized(o.widthLabel),
    lengthLabel: asLocalized(o.lengthLabel),
    selectedLabel: asLocalized(o.selectedLabel),
    widths: asWidths(o.widths),
    lengths: asWidths(o.lengths),
    nameRules: asNameRules(o.nameRules),
    allowOther: !!o.allowOther,
  };
}

/** Sanitize the config to the stored shape (never trust the client). */
function serializeConfig(c: SizeEngineConfig): Record<string, unknown> {
  const dim = (arr: SizeWidth[] | SizeLength[]) =>
    (arr || []).filter(Boolean).map((d) => ({
      cm: Number.isFinite(d.cm) ? d.cm : 0,
      priceDelta: Number.isFinite(d.priceDelta) ? d.priceDelta : 0,
      default: !!d.default,
    }));
  return {
    widthLabel: c.widthLabel ?? { ...empty },
    lengthLabel: c.lengthLabel ?? { ...empty },
    selectedLabel: c.selectedLabel ?? { ...empty },
    widths: dim(c.widths),
    lengths: dim(c.lengths),
    nameRules: (c.nameRules || []).filter(Boolean).map((r) => ({
      maxWidthCm: Number.isFinite(r.maxWidthCm) ? r.maxWidthCm : 0,
      label: r.label ?? { ...empty },
    })),
    allowOther: !!c.allowOther,
  };
}

function fromRow(r: Record<string, any>): AdminSizeEngine {
  return {
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    name: asLocalized(r.name),
    description: asLocalized(r.description),
    config: asConfig(r.config),
    isActive: r.is_active !== false,
    position: Number(r.position ?? 0),
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function toRow(input: SaveSizeEngineInput): DbRowDraft {
  return {
    slug: input.slug.trim(),
    name: input.name, // jsonb NOT NULL
    description: input.description ?? null,
    config: serializeConfig(input.config), // jsonb NOT NULL DEFAULT '{}'
    is_active: input.isActive,
    position: input.position ?? 0,
  };
}

const LIST_COLUMNS = 'id, slug, name, description, config, is_active, position, updated_at';

const crud = createCrud<AdminSizeEngine, SaveSizeEngineInput>({
  table: 'size_engines',
  listColumns: LIST_COLUMNS,
  order: { column: 'position', ascending: true },
  searchColumns: ['name->>he', 'name->>en', 'slug'],
  authorColumns: { created: 'created_by', updated: 'updated_by' },
  fromRow,
  toRow,
});

export const listSizeEngines = crud.list;
export const getSizeEngine = crud.getById;
export const saveSizeEngine = crud.save;
export const deleteSizeEngine = crud.remove;

function withCopySuffix(name: LocalizedText): LocalizedText {
  return { he: name.he ? `${name.he} (نسخة)` : '', en: `${name.en || 'Size engine'} (copy)` };
}

async function uniqueSlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? `${base}-copy` : `${base}-copy-${i + 1}`;
    const { data } = await admin.from('size_engines').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-copy-${Date.now()}`;
}

export async function duplicateSizeEngine(id: string, actorId?: string): Promise<{ id: string }> {
  const src = await crud.getById(id);
  if (!src) throw new Error('Size engine not found.');
  const slug = await uniqueSlug(src.slug || 'size-engine');
  return crud.save(
    { slug, name: withCopySuffix(src.name), description: src.description, config: src.config, isActive: src.isActive, position: src.position },
    actorId,
  );
}

export async function bulkDeleteSizeEngines(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('size_engines').delete().in('id', ids).select('id');
  if (error) throw new Error(error.message || 'Could not delete the selected size engines.');
  return data?.length ?? 0;
}

/** Lightweight options for the per-product size-engine picker (Phase 3). */
export async function listSizeEngineOptions(): Promise<{ id: string; name: LocalizedText }[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('size_engines')
    .select('id, name, position')
    .eq('is_active', true)
    .order('position', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id as string, name: asLocalized(r.name) }));
}
