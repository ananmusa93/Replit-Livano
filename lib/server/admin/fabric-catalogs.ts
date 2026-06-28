import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createCrud, type DbRowDraft } from '@/lib/server/admin/crud-factory';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Fabric Catalogs data layer (Configurator Engine, Layer-1 global library).
 * A flat createCrud table: each catalog carries its colours as a jsonb ARRAY
 * (FabricColor[]) — no nested child-table save, consistent with size_engines.config.
 * The shape is the storefront contract (lib/configurator/types.ts FabricCatalog/
 * FabricColor) so the Phase-2 loader hydrates it verbatim. Authoring only here;
 * authorization is enforced in the Server Actions (catalog.manage).
 */

const empty: LocalizedText = { he: '', en: '' };
export type FabricColorStatus = 'available' | 'out_of_stock';

export interface AdminFabricColor {
  id: string; // stable id (kept across edits so saved cart selections resolve)
  code: string;
  name: LocalizedText;
  hex: string;
  status: FabricColorStatus;
  priceDelta: number;
  isDefault: boolean;
}

export interface AdminFabricCatalog {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  fullImage: string;
  colors: AdminFabricColor[];
  isActive: boolean;
  position: number;
  updatedAt: string;
}

export interface SaveFabricCatalogInput {
  id?: string;
  slug: string;
  name: LocalizedText;
  description?: LocalizedText;
  fullImage?: string;
  colors: AdminFabricColor[];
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

function asColors(v: unknown): AdminFabricColor[] {
  if (!Array.isArray(v)) return [];
  return v.map((c) => {
    const o = (c ?? {}) as Record<string, any>;
    return {
      id: typeof o.id === 'string' && o.id ? o.id : String(o.code ?? ''),
      code: typeof o.code === 'string' ? o.code : '',
      name: asLocalized(o.name),
      hex: typeof o.hex === 'string' ? o.hex : '#000000',
      status: o.status === 'out_of_stock' ? 'out_of_stock' : 'available',
      priceDelta: Number(o.priceDelta ?? o.price_delta ?? 0),
      isDefault: !!(o.isDefault ?? o.default),
    };
  });
}

/** Sanitize the colours array to the stored shape (never trust the client). */
function serializeColors(colors: AdminFabricColor[]): Record<string, unknown>[] {
  return (colors || []).filter(Boolean).map((c) => ({
    id: String(c.id || c.code || '').trim(),
    code: c.code?.trim() ?? '',
    name: c.name ?? { ...empty },
    hex: c.hex?.trim() || '#000000',
    status: c.status === 'out_of_stock' ? 'out_of_stock' : 'available',
    priceDelta: Number.isFinite(c.priceDelta) ? c.priceDelta : 0,
    default: !!c.isDefault,
  }));
}

function fromRow(r: Record<string, any>): AdminFabricCatalog {
  return {
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    name: asLocalized(r.name),
    description: asLocalized(r.description),
    fullImage: (r.full_image as string | null) ?? '',
    colors: asColors(r.colors),
    isActive: r.is_active !== false,
    position: Number(r.position ?? 0),
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function toRow(input: SaveFabricCatalogInput): DbRowDraft {
  return {
    slug: input.slug.trim(),
    name: input.name, // jsonb NOT NULL (always provided)
    description: input.description ?? null,
    full_image: input.fullImage?.trim() ? input.fullImage.trim() : null,
    colors: serializeColors(input.colors), // jsonb NOT NULL DEFAULT '[]'
    is_active: input.isActive,
    position: input.position ?? 0,
  };
}

const LIST_COLUMNS = 'id, slug, name, description, full_image, colors, is_active, position, updated_at';

const crud = createCrud<AdminFabricCatalog, SaveFabricCatalogInput>({
  table: 'fabric_catalogs',
  listColumns: LIST_COLUMNS,
  order: { column: 'position', ascending: true },
  searchColumns: ['name->>he', 'name->>en', 'slug'],
  authorColumns: { created: 'created_by', updated: 'updated_by' },
  fromRow,
  toRow,
  mediaUsages: (input) => [{ field: 'full_image', paths: input.fullImage?.trim() ? [input.fullImage.trim()] : [] }],
});

export const listFabricCatalogs = crud.list;
export const getFabricCatalog = crud.getById;
export const saveFabricCatalog = crud.save;
export const deleteFabricCatalog = crud.remove;

function withCopySuffix(name: LocalizedText): LocalizedText {
  return { he: name.he ? `${name.he} (نسخة)` : '', en: `${name.en || 'Catalog'} (copy)` };
}

async function uniqueSlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? `${base}-copy` : `${base}-copy-${i + 1}`;
    const { data } = await admin.from('fabric_catalogs').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-copy-${Date.now()}`;
}

export async function duplicateFabricCatalog(id: string, actorId?: string): Promise<{ id: string }> {
  const src = await crud.getById(id);
  if (!src) throw new Error('Fabric catalog not found.');
  const slug = await uniqueSlug(src.slug || 'catalog');
  return crud.save(
    {
      slug,
      name: withCopySuffix(src.name),
      description: src.description,
      fullImage: src.fullImage,
      colors: src.colors,
      isActive: src.isActive,
      position: src.position,
    },
    actorId,
  );
}

export async function bulkDeleteFabricCatalogs(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  await admin.from('media_usages').delete().eq('entity_table', 'fabric_catalogs').in('entity_id', ids);
  const { data, error } = await admin.from('fabric_catalogs').delete().in('id', ids).select('id');
  if (error) throw new Error(error.message || 'Could not delete the selected catalogs.');
  return data?.length ?? 0;
}

/** Lightweight options for the per-product fabric checklist (Phase 3). */
export async function listFabricCatalogOptions(): Promise<{ id: string; name: LocalizedText }[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('fabric_catalogs')
    .select('id, name, position')
    .eq('is_active', true)
    .order('position', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id as string, name: asLocalized(r.name) }));
}
