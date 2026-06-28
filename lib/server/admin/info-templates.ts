import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createCrud, type DbRowDraft } from '@/lib/server/admin/crud-factory';
import type { LocalizedText } from '@/lib/utils';
import { normalizeInfoTabs, type ProductInfoTab } from '@/lib/config/product-info-tabs';

/**
 * Admin Product Information Templates data layer (Configurator Layer-1 library).
 * A flat createCrud table; the default tabs live as a jsonb array (ProductInfoTab[])
 * on the row. Applying a template COPIES its tabs into a product (the product then
 * overrides freely — the template is never affected).
 */

const empty: LocalizedText = { he: '', en: '' };

export interface AdminInfoTemplate {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  tabs: ProductInfoTab[];
  isActive: boolean;
  position: number;
  updatedAt: string;
}

export interface SaveInfoTemplateInput {
  id?: string;
  slug: string;
  name: LocalizedText;
  description?: LocalizedText;
  tabs: ProductInfoTab[];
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

/** Sanitize tabs to the stored shape (never trust the client). */
function serializeTabs(tabs: ProductInfoTab[]): Record<string, unknown>[] {
  return normalizeInfoTabs(tabs).map((t) => ({
    key: t.key,
    title: t.title,
    body: t.body,
    bullets: t.bullets,
    image: t.image,
    showDimensions: t.showDimensions,
    enabled: t.enabled,
  }));
}

function fromRow(r: Record<string, any>): AdminInfoTemplate {
  return {
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    name: asLocalized(r.name),
    description: asLocalized(r.description),
    tabs: normalizeInfoTabs(r.tabs),
    isActive: r.is_active !== false,
    position: Number(r.position ?? 0),
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function toRow(input: SaveInfoTemplateInput): DbRowDraft {
  return {
    slug: input.slug.trim(),
    name: input.name, // jsonb NOT NULL
    description: input.description ?? null,
    tabs: serializeTabs(input.tabs), // jsonb NOT NULL DEFAULT '[]'
    is_active: input.isActive,
    position: input.position ?? 0,
  };
}

const LIST_COLUMNS = 'id, slug, name, description, tabs, is_active, position, updated_at';

const crud = createCrud<AdminInfoTemplate, SaveInfoTemplateInput>({
  table: 'product_info_templates',
  listColumns: LIST_COLUMNS,
  order: { column: 'position', ascending: true },
  searchColumns: ['name->>he', 'name->>en', 'slug'],
  authorColumns: { created: 'created_by', updated: 'updated_by' },
  fromRow,
  toRow,
});

export const listInfoTemplates = crud.list;
export const getInfoTemplate = crud.getById;
export const saveInfoTemplate = crud.save;
export const deleteInfoTemplate = crud.remove;

function withCopySuffix(name: LocalizedText): LocalizedText {
  return { he: name.he ? `${name.he} (نسخة)` : '', en: `${name.en || 'Template'} (copy)` };
}

async function uniqueSlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? `${base}-copy` : `${base}-copy-${i + 1}`;
    const { data } = await admin.from('product_info_templates').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-copy-${Date.now()}`;
}

export async function duplicateInfoTemplate(id: string, actorId?: string): Promise<{ id: string }> {
  const src = await crud.getById(id);
  if (!src) throw new Error('Template not found.');
  const slug = await uniqueSlug(src.slug || 'template');
  return crud.save(
    { slug, name: withCopySuffix(src.name), description: src.description, tabs: src.tabs, isActive: src.isActive, position: src.position },
    actorId,
  );
}

export async function bulkDeleteInfoTemplates(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('product_info_templates').delete().in('id', ids).select('id');
  if (error) throw new Error(error.message || 'Could not delete the selected templates.');
  return data?.length ?? 0;
}

/** Active templates (id + name + tabs) for the product editor's "Apply template" picker. */
export type InfoTemplateOption = { id: string; name: LocalizedText; tabs: ProductInfoTab[] };

export async function getInfoTemplateOptions(): Promise<InfoTemplateOption[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('product_info_templates')
    .select('id, name, tabs, position')
    .eq('is_active', true)
    .order('position', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id as string, name: asLocalized(r.name), tabs: normalizeInfoTabs(r.tabs) }));
}
