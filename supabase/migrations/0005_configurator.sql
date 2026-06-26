-- LivanoHome Storefront — 0005: Product configurator + rich PDP foundation
-- ---------------------------------------------------------------------------
-- Goal: give the data-driven configurator (today seed-only in
-- lib/configurator/* + lib/data/products-detail-seed.ts + fabric-catalogs.ts)
-- a real, future-proof schema so products, option groups, fabrics, tabs,
-- reviews, FAQ and related items become dashboard-managed — WITHOUT redesigning
-- later.
--
-- Scope here = schema only. Tables are created INERT (no per-product backfill):
-- the PDP keeps reading the in-repo seed until a DB loader is wired in a later
-- slice, so this migration changes nothing observable. Creating the schema now
-- satisfies the "support the future configurator without breaking the schema"
-- requirement.
--
-- Architecture choices
--   * option_groups.product_id (nullable) is the primary assignment path; a
--     join table (product_option_groups) also exists so a group can be made
--     reusable across products later — both paths supported, no migration debt.
--   * Fabrics: a master library (fabric_catalogs + fabric_colors) with a
--     per-product availability/override table (product_fabric_availability) —
--     master price_delta with an optional per-product price_override.
--   * PDP gallery reuses the existing product_images table (0001) — no second
--     image table is created (avoids two competing image sources).
--   * products.rating / review_count stay the displayed aggregates;
--     product_reviews is the detail store (aggregate recompute wired later).
--
-- Run AFTER 0004_home_cms.sql. Reuses set_updated_at(). Fully idempotent.
-- ===========================================================================

-- ── 1. Product detail columns (rich PDP head) ─────────────────────────────
alter table products add column if not exists sku text;
alter table products add column if not exists subtitle jsonb;             -- {he,en}
alter table products add column if not exists highlights jsonb;           -- [{he,en}, ...] selling points
alter table products add column if not exists production_days_min int;
alter table products add column if not exists production_days_max int;
alter table products add column if not exists detail_status text not null default 'draft'; -- draft | published (PDP readiness)

-- SKU is unique when present (partial unique index allows many NULLs).
create unique index if not exists products_sku_key on products (sku) where sku is not null;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_detail_status_check') then
    alter table products add constraint products_detail_status_check
      check (detail_status in ('draft','published'));
  end if;
end $$;

-- ── 2. Option groups + options (the configurator engine) ──────────────────
create table if not exists option_groups (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references products(id) on delete cascade,  -- null = reusable/global group
  key text not null,                              -- 'size' | 'frame' | 'legs' | ...
  label jsonb not null,                           -- {he,en}
  kind text not null default 'single',            -- single | multiple | dimension | fabric
  is_required boolean not null default false,
  position int not null default 0,
  config jsonb,                                   -- engine-specific (dimension min/max, etc.)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists option_groups_product_idx on option_groups (product_id);

create table if not exists options (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references option_groups(id) on delete cascade,
  key text not null,
  label jsonb not null,                           -- {he,en}
  price_delta numeric(12,2) not null default 0,
  is_default boolean not null default false,
  is_available boolean not null default true,
  position int not null default 0,
  metadata jsonb,                                 -- e.g. linked size, swatch, image
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists options_group_idx on options (group_id);

-- Reusable-group → product link (optional alternative to option_groups.product_id).
create table if not exists product_option_groups (
  product_id uuid not null references products(id) on delete cascade,
  group_id uuid not null references option_groups(id) on delete cascade,
  position int not null default 0,
  primary key (product_id, group_id)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'option_groups_kind_check') then
    alter table option_groups add constraint option_groups_kind_check
      check (kind in ('single','multiple','dimension','fabric'));
  end if;
end $$;

-- ── 3. Fabric master library + per-product availability ───────────────────
create table if not exists fabric_catalogs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null,                            -- {he,en}
  description jsonb,                              -- {he,en}
  price_delta numeric(12,2) not null default 0,   -- master upcharge
  position int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists fabric_colors (
  id uuid primary key default gen_random_uuid(),
  catalog_id uuid not null references fabric_catalogs(id) on delete cascade,
  key text not null,
  name jsonb not null,                            -- {he,en}
  swatch_hex text,
  swatch_path text,                               -- storage path for a swatch image
  position int not null default 0,
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists fabric_colors_catalog_idx on fabric_colors (catalog_id);

create table if not exists product_fabric_availability (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  catalog_id uuid not null references fabric_catalogs(id) on delete cascade,
  price_override numeric(12,2),                   -- null = use master price_delta
  is_available boolean not null default true,
  position int not null default 0,
  unique (product_id, catalog_id)
);
create index if not exists pfa_product_idx on product_fabric_availability (product_id);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'fabric_catalogs_slug_format') then
    alter table fabric_catalogs add constraint fabric_catalogs_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
end $$;

-- ── 4. PDP content: tabs, reviews, FAQ, related ───────────────────────────
create table if not exists product_tabs (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  key text not null,                              -- 'description' | 'specs' | 'care' | 'shipping' ...
  title jsonb not null,                           -- {he,en}
  body jsonb,                                     -- {he,en} (rich content)
  position int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists product_tabs_product_idx on product_tabs (product_id);

create table if not exists product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  author text not null,
  rating int not null default 5,
  body jsonb,                                     -- {he,en}
  is_visible boolean not null default true,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists product_reviews_product_idx on product_reviews (product_id);

create table if not exists product_faq (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  question jsonb not null,                        -- {he,en}
  answer jsonb not null,                          -- {he,en}
  position int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists product_faq_product_idx on product_faq (product_id);

create table if not exists product_related (
  product_id uuid not null references products(id) on delete cascade,
  related_product_id uuid not null references products(id) on delete cascade,
  position int not null default 0,
  primary key (product_id, related_product_id)
);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'product_reviews_rating_check') then
    alter table product_reviews add constraint product_reviews_rating_check
      check (rating >= 0 and rating <= 5);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'product_related_no_self') then
    alter table product_related add constraint product_related_no_self
      check (product_id <> related_product_id);
  end if;
end $$;

-- ── 5. Configurator defaults (settings) ───────────────────────────────────
insert into settings (key, value) values
('configurator_defaults', '{
  "currency": "ILS",
  "requireSelectionByDefault": true,
  "fabricColorFallback": null
}'::jsonb)
on conflict (key) do nothing;

-- ── 6. updated_at triggers (tables that carry updated_at) ──────────────────
do $$
declare t text;
begin
  foreach t in array array[
    'option_groups','options','fabric_catalogs','fabric_colors',
    'product_tabs','product_faq'
  ] loop
    execute format('drop trigger if exists %I_set_updated_at on %I;', t, t);
    execute format('create trigger %I_set_updated_at before update on %I for each row execute function set_updated_at();', t, t);
  end loop;
end $$;

-- ── 7. RLS: public read on all configurator tables; writes service-role only
do $$
declare t text;
begin
  foreach t in array array[
    'option_groups','options','product_option_groups',
    'fabric_catalogs','fabric_colors','product_fabric_availability',
    'product_tabs','product_reviews','product_faq','product_related'
  ] loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "public read %s" on %I;', t, t);
    execute format('create policy "public read %s" on %I for select using (true);', t, t);
  end loop;
end $$;
