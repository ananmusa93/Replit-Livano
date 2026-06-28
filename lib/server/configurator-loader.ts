import 'server-only';
import type { getSupabaseServer } from '@/lib/supabase/server';
import type { ConfiguratorGroup } from '@/lib/configurator/types';
import {
  buildGroupsFromConfig,
  type AddonLib,
  type ConfiguratorConfig,
  type ConfiguratorLibraries,
  type FabricCatalogLib,
  type SizeEngineConfig,
} from '@/lib/configurator/registry';

/**
 * DB read path for the Configurator Engine (Phase 2). Resolves a product's
 * `configurator` jsonb (Layer 2) + the referenced global libraries (Layer 1) into
 * the storefront `ConfiguratorGroup[]`, via the engine registry's `toGroup`.
 *
 * Returns null whenever nothing usable resolves — no `configurator` set, an
 * error, or the referenced libraries are missing — so the caller falls back to
 * the in-repo seed template (zero behavior change until a product is authored).
 * Reads use the public-read (anon) server client; RLS allows SELECT on the
 * library tables.
 */

type Supabase = NonNullable<ReturnType<typeof getSupabaseServer>>;
type Row = Record<string, any>;

function parseConfig(raw: unknown): ConfiguratorConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, any>;
  // At least one section must be present to be a real config.
  if (!o.size && !o.fabric && !o.addons && !o.notes && !o.details) return null;
  return o as ConfiguratorConfig;
}

/** Keep the caller-specified order (config arrays), not the DB return order. */
function orderByIds<T extends Row>(rows: T[], ids: string[], key = 'id'): T[] {
  const byId = new Map(rows.map((r) => [String(r[key]), r]));
  return ids.map((id) => byId.get(String(id))).filter((r): r is T => !!r);
}

export async function loadConfiguratorGroups(supabase: Supabase, product: Row): Promise<ConfiguratorGroup[] | null> {
  const config = parseConfig(product.configurator);
  if (!config) return null;

  try {
    const engineId = config.size?.enabled ? config.size.engineId : null;
    const catalogIds = config.fabric?.enabled ? config.fabric.catalogIds ?? [] : [];
    const addonIds = config.addons?.enabled ? config.addons.addonIds ?? [] : [];

    const [sizeRes, fabricRes, addonRes] = await Promise.all([
      engineId
        ? supabase.from('size_engines').select('config, is_active').eq('id', engineId).maybeSingle()
        : Promise.resolve({ data: null, error: null } as const),
      catalogIds.length
        ? supabase.from('fabric_catalogs').select('id, slug, name, description, tags, full_image, colors, is_active').in('id', catalogIds)
        : Promise.resolve({ data: [], error: null } as const),
      addonIds.length
        ? supabase.from('addons').select('id, slug, name, description, category, price, icon, image_path, picker, add_label, change_label, is_active').in('id', addonIds)
        : Promise.resolve({ data: [], error: null } as const),
    ]);

    // Any hard error on a referenced library → bail to the seed fallback.
    if (sizeRes.error || fabricRes.error || addonRes.error) return null;

    const sizeRow = sizeRes.data as Row | null;
    const sizeEngine =
      sizeRow && sizeRow.is_active !== false && sizeRow.config && typeof sizeRow.config === 'object'
        ? { config: sizeRow.config as SizeEngineConfig }
        : null;

    const fabricCatalogs: FabricCatalogLib[] = orderByIds((fabricRes.data as Row[]) ?? [], catalogIds)
      .filter((r) => r.is_active !== false)
      .map((r) => ({
        slug: (r.slug as string) ?? '',
        name: r.name,
        description: r.description ?? undefined,
        tags: Array.isArray(r.tags) ? r.tags : undefined,
        fullImage: (r.full_image as string | null) ?? undefined,
        colors: Array.isArray(r.colors)
          ? r.colors.map((c: Row) => ({
              id: String(c.id ?? c.code ?? ''),
              code: String(c.code ?? ''),
              name: c.name,
              hex: String(c.hex ?? '#000000'),
              status: c.status === 'out_of_stock' ? ('out_of_stock' as const) : ('available' as const),
              priceDelta: typeof c.priceDelta === 'number' ? c.priceDelta : Number(c.priceDelta ?? 0),
              default: !!c.default,
            }))
          : [],
      }));

    const addons: AddonLib[] = orderByIds((addonRes.data as Row[]) ?? [], addonIds)
      .filter((r) => r.is_active !== false)
      .map((r) => ({
        slug: (r.slug as string) ?? '',
        name: r.name,
        description: r.description ?? undefined,
        category: r.category ?? undefined,
        price: Number(r.price ?? 0),
        icon: (r.icon as string | null) ?? undefined,
        image: (r.image_path as string | null) ?? undefined,
        picker: !!r.picker,
        addLabel: r.add_label ?? undefined,
        changeLabel: r.change_label ?? undefined,
      }));

    // Integrity guard: a section the author ENABLED that references libraries which
    // ALL failed to resolve (deleted/deactivated/renamed) is a broken/stale config —
    // NOT an intentional "empty" section. Falling through would silently DROP that
    // section (e.g. a required Fabric & Color section vanishing). Instead, fall back
    // to the seed template so a referenced section never disappears without a trace.
    // (Disabled sections, and partial resolution where SOME options survive, are fine.)
    const sizeBroken = !!(config.size?.enabled && engineId && !sizeEngine);
    const fabricBroken = !!(config.fabric?.enabled && catalogIds.length > 0 && fabricCatalogs.length === 0);
    const addonsBroken = !!(config.addons?.enabled && addonIds.length > 0 && addons.length === 0);
    if (sizeBroken || fabricBroken || addonsBroken) return null;

    const libraries: ConfiguratorLibraries = { sizeEngine, fabricCatalogs, addons };
    return buildGroupsFromConfig({ config, libraries });
  } catch {
    return null; // never break the PDP on a configurator read error
  }
}
