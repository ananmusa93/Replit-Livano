-- LivanoHome Storefront — 0012: Configurator Engine — global libraries (Layer 1)
-- ---------------------------------------------------------------------------
-- Turns the configurator into a dashboard-managed engine (scope doc:
-- "Livano Configurator Engine"). Adds the doc's typed GLOBAL LIBRARIES and the
-- per-product config column, superseding the generic (inert, unused)
-- option_groups/options model from 0005 — those tables are left in place but are
-- no longer the source of truth (retire in a later cleanup).
--
-- Layer 1 libraries (this migration):
--   * size_engines   — reusable dimension engines; each owns its full structure
--                       (widths/lengths/name-rules/allowOther) in `config` jsonb,
--                       hydrated straight into the storefront SizeGroup shape.
--   * fabric_catalogs — extend the 0005 master library to the storefront
--                       FabricCatalog shape (full image + tags) and store the
--                       colours as a jsonb ARRAY (FabricColor[]) on the catalog,
--                       so 0005's fabric_colors child table is superseded/unused.
--   * addons         — reusable add-on library (storefront AddonItem shape +
--                       the doc's price_type / product_types).
-- Layer 2 (per-product): products.configurator jsonb — the checklist model
--   { size:{enabled,engineId}, fabric:{enabled,catalogIds[]},
--     addons:{enabled,addonIds[]}, notes:{enabled}, details:{enabled,tabs[]} }
--   Authored in the product Configurator tab (Phase 3); read by the storefront
--   loader (Phase 2). Nullable → null means "use the default template" (current
--   behavior), so this migration changes nothing observable.
--
-- Run AFTER 0011. Reuses set_updated_at(). Fully idempotent. Schema only — the
-- existing seed catalogs/sizes/add-ons are migrated into these tables at the
-- Phase-2 cutover (with the storefront loader flip), keeping a seed fallback.
-- ===========================================================================

-- ── 1. Size Engines (reusable dimension engines) ──────────────────────────
create table if not exists size_engines (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null,                              -- {he,en}
  description jsonb,                                -- {he,en}
  config jsonb not null default '{}'::jsonb,        -- SizeGroup structure: {widthLabel,lengthLabel,selectedLabel?,widths[],lengths[],nameRules[],allowOther}
  is_active boolean not null default true,
  position int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── 2. Add-on library ─────────────────────────────────────────────────────
create table if not exists addons (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null,                              -- {he,en} (storefront AddonItem.title)
  description jsonb,                                -- {he,en}
  category jsonb,                                   -- {he,en}
  price numeric(12,2) not null default 0,
  price_type text not null default 'fixed',         -- fixed | (future: per_unit, percentage)
  product_types jsonb,                              -- ["bed","sofa",...] (advisory filter)
  image_path text,                                  -- storage path (AddonItem.image)
  icon text,                                        -- AddonItem.icon key (package|bed|sparkles)
  picker boolean not null default false,            -- opens a chooser modal on the PDP
  add_label jsonb,                                  -- {he,en} (AddonItem.addLabel)
  change_label jsonb,                               -- {he,en} (AddonItem.changeLabel)
  is_active boolean not null default true,
  position int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── 3. Extend the fabric master library (0005) to the storefront shape ─────
-- Colours are stored as a jsonb ARRAY on the catalog (FabricColor[]), consistent
-- with size_engines.config — no nested child-table save. 0005's fabric_colors
-- table is left in place but superseded (unused).
alter table fabric_catalogs add column if not exists colors jsonb not null default '[]'::jsonb;  -- FabricColor[] {code,name{he,en},hex,status,priceDelta,default}
alter table fabric_catalogs add column if not exists full_image text;        -- FabricCatalog.fullImage (storage path)
alter table fabric_catalogs add column if not exists tags jsonb;             -- FabricCatalog.tags [{he,en}]
alter table fabric_catalogs add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table fabric_catalogs add column if not exists updated_by uuid references auth.users(id) on delete set null;

-- ── 4. Per-product configurator config (Layer 2 — checklist model) ─────────
alter table products add column if not exists configurator jsonb;            -- null = default template (no behavior change)

-- ── 5. Slug-format checks ─────────────────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'size_engines_slug_format') then
    alter table size_engines add constraint size_engines_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'addons_slug_format') then
    alter table addons add constraint addons_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'addons_price_type_check') then
    alter table addons add constraint addons_price_type_check
      check (price_type in ('fixed','per_unit','percentage'));
  end if;
end $$;

-- ── 6. updated_at triggers (new tables) ───────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['size_engines','addons'] loop
    execute format('drop trigger if exists %I_set_updated_at on %I;', t, t);
    execute format('create trigger %I_set_updated_at before update on %I for each row execute function set_updated_at();', t, t);
  end loop;
end $$;

-- ── 7. RLS: public read; writes service-role only (matches 0005/0011) ──────
do $$
declare t text;
begin
  foreach t in array array['size_engines','addons'] loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "public read %s" on %I;', t, t);
    execute format('create policy "public read %s" on %I for select using (true);', t, t);
  end loop;
end $$;

-- ── 8. Explicit grants (belt-and-suspenders, mirrors 0011) ────────────────
grant select on size_engines, addons to anon, authenticated;
grant all on size_engines, addons to service_role;
