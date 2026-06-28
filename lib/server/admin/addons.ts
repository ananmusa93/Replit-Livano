import 'server-only';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { createCrud, type DbRowDraft } from '@/lib/server/admin/crud-factory';
import type { LocalizedText } from '@/lib/utils';

/**
 * Admin Add-ons data layer (Configurator Engine, Layer-1 global library).
 * A flat createCrud table — one reusable accessory (Storage Box, Mattress, USB …)
 * the merchandiser can offer on any product. Shape mirrors the storefront
 * AddonItem (+ the scope doc's price_type / product_types) so the Phase-2 loader
 * hydrates it verbatim into an AddonsGroup item.
 */

const empty: LocalizedText = { he: '', en: '' };

export type AddonPriceType = 'fixed' | 'per_unit' | 'percentage';

export interface AdminAddon {
  id: string;
  slug: string;
  name: LocalizedText; // storefront AddonItem.title
  description: LocalizedText;
  category: LocalizedText;
  price: number;
  priceType: AddonPriceType;
  productTypes: string[];
  imagePath: string;
  icon: string; // 'package' | 'bed' | 'sparkles' | ''
  picker: boolean;
  addLabel: LocalizedText;
  changeLabel: LocalizedText;
  isActive: boolean;
  position: number;
  updatedAt: string;
}

export interface SaveAddonInput {
  id?: string;
  slug: string;
  name: LocalizedText;
  description?: LocalizedText;
  category?: LocalizedText;
  price: number;
  priceType: AddonPriceType;
  productTypes?: string[];
  imagePath?: string;
  icon?: string;
  picker: boolean;
  addLabel?: LocalizedText;
  changeLabel?: LocalizedText;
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
function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => String(x ?? '').trim()).filter(Boolean);
}
function asPriceType(v: unknown): AddonPriceType {
  return v === 'per_unit' || v === 'percentage' ? v : 'fixed';
}

function fromRow(r: Record<string, any>): AdminAddon {
  return {
    id: r.id as string,
    slug: (r.slug as string) ?? '',
    name: asLocalized(r.name),
    description: asLocalized(r.description),
    category: asLocalized(r.category),
    price: Number(r.price ?? 0),
    priceType: asPriceType(r.price_type),
    productTypes: asStringArray(r.product_types),
    imagePath: (r.image_path as string | null) ?? '',
    icon: (r.icon as string | null) ?? '',
    picker: !!r.picker,
    addLabel: asLocalized(r.add_label),
    changeLabel: asLocalized(r.change_label),
    isActive: r.is_active !== false,
    position: Number(r.position ?? 0),
    updatedAt: (r.updated_at as string) ?? '',
  };
}

function ltOrNull(v?: LocalizedText): LocalizedText | null {
  if (v && (v.he?.trim() || v.en?.trim())) return v;
  return null;
}

function toRow(input: SaveAddonInput): DbRowDraft {
  return {
    slug: input.slug.trim(),
    name: input.name, // jsonb NOT NULL
    description: ltOrNull(input.description),
    category: ltOrNull(input.category),
    price: Number.isFinite(input.price) ? input.price : 0,
    price_type: asPriceType(input.priceType),
    product_types: input.productTypes ?? [],
    image_path: input.imagePath?.trim() ? input.imagePath.trim() : null,
    icon: input.icon?.trim() ? input.icon.trim() : null,
    picker: input.picker,
    add_label: ltOrNull(input.addLabel),
    change_label: ltOrNull(input.changeLabel),
    is_active: input.isActive,
    position: input.position ?? 0,
  };
}

const LIST_COLUMNS =
  'id, slug, name, description, category, price, price_type, product_types, image_path, icon, picker, add_label, change_label, is_active, position, updated_at';

const crud = createCrud<AdminAddon, SaveAddonInput>({
  table: 'addons',
  listColumns: LIST_COLUMNS,
  order: { column: 'position', ascending: true },
  searchColumns: ['name->>he', 'name->>en', 'slug'],
  authorColumns: { created: 'created_by', updated: 'updated_by' },
  fromRow,
  toRow,
  mediaUsages: (input) => [{ field: 'image_path', paths: input.imagePath?.trim() ? [input.imagePath.trim()] : [] }],
});

export const listAddons = crud.list;
export const getAddon = crud.getById;
export const saveAddon = crud.save;
export const deleteAddon = crud.remove;

function withCopySuffix(name: LocalizedText): LocalizedText {
  return { he: name.he ? `${name.he} (نسخة)` : '', en: `${name.en || 'Add-on'} (copy)` };
}

async function uniqueSlug(base: string): Promise<string> {
  const admin = getSupabaseAdmin();
  for (let i = 0; i < 50; i++) {
    const candidate = i === 0 ? `${base}-copy` : `${base}-copy-${i + 1}`;
    const { data } = await admin.from('addons').select('id').eq('slug', candidate).maybeSingle();
    if (!data) return candidate;
  }
  return `${base}-copy-${Date.now()}`;
}

export async function duplicateAddon(id: string, actorId?: string): Promise<{ id: string }> {
  const src = await crud.getById(id);
  if (!src) throw new Error('Add-on not found.');
  const slug = await uniqueSlug(src.slug || 'addon');
  return crud.save(
    {
      slug,
      name: withCopySuffix(src.name),
      description: src.description,
      category: src.category,
      price: src.price,
      priceType: src.priceType,
      productTypes: src.productTypes,
      imagePath: src.imagePath,
      icon: src.icon,
      picker: src.picker,
      addLabel: src.addLabel,
      changeLabel: src.changeLabel,
      isActive: src.isActive,
      position: src.position,
    },
    actorId,
  );
}

export async function bulkDeleteAddons(ids: string[]): Promise<number> {
  if (!ids.length) return 0;
  const admin = getSupabaseAdmin();
  await admin.from('media_usages').delete().eq('entity_table', 'addons').in('entity_id', ids);
  const { data, error } = await admin.from('addons').delete().in('id', ids).select('id');
  if (error) throw new Error(error.message || 'Could not delete the selected add-ons.');
  return data?.length ?? 0;
}

/** Lightweight options for the per-product add-on checklist (Phase 3). */
export async function listAddonOptions(): Promise<{ id: string; name: LocalizedText }[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('addons')
    .select('id, name, position')
    .eq('is_active', true)
    .order('position', { ascending: true });
  if (error || !data) return [];
  return data.map((r) => ({ id: r.id as string, name: asLocalized(r.name) }));
}
