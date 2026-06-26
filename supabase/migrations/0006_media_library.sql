-- LivanoHome Storefront — 0006: Media Library foundation
-- ---------------------------------------------------------------------------
-- Goal: a central registry of uploaded media the CMS will manage — browse,
-- search, organize (folders + tags), reuse, edit bilingual alt/title/caption
-- (SEO + a11y), replace-in-place, dedupe, and SAFELY delete (knowing where each
-- asset is used). Future-proof so we never have to redesign the media model.
--
-- DESIGN PRINCIPLES (mirror 0001/0003/0005 verbatim)
--   * Bilingual content = jsonb {he,en} (alt / title / caption).
--   * Public read via RLS using(true); writes are SERVICE-ROLE only (no write
--     policies). The admin CMS writes via the service-role client, which
--     bypasses RLS — identical to every prior migration.
--   * Fully idempotent: create-if-not-exists, add-column-if-not-exists,
--     pg_constraint guards for CHECK/FK, guarded backfill. Safe to re-run.
--   * Reuses set_updated_at() (0001).
--
-- LOOSE COUPLING (the core architectural choice)
--   Existing entities keep their TEXT path columns (products.image_path,
--   product_images.storage_path, hero_slides.image_path, …). This migration
--   does NOT rewrite them and does NOT add FKs to them. The media registry is
--   keyed on (bucket, storage_path) — the SAME identifier the storage seam
--   lib/storage.ts::imageUrl() already resolves — so an entity row and its
--   media_assets row are linked *by value* (the path), not by a hard FK.
--   This means: register media now with ZERO risk to the storefront, and TIGHTEN
--   to optional FK columns later (e.g. products.image_asset_id) additively,
--   WITHOUT redesigning anything here.
--
-- Run AFTER 0005_configurator.sql (the §8 backfill reads promo_banners [0004],
-- pages [0003] and fabric_colors.swatch_path [0005]). Reuses set_updated_at().
-- Fully idempotent.
-- ===========================================================================

create extension if not exists pgcrypto;

-- ── 1. Folders (hierarchical organization) ────────────────────────────────
-- A nestable tree (self-FK, mirrors categories.parent_id from 0003). Cheap now,
-- universally expected in a premium media library; deleting a folder orphans its
-- assets to "unfiled" (on delete set null) rather than destroying media.
create table if not exists media_folders (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid references media_folders(id) on delete set null,
  name jsonb not null,                              -- {he,en}
  slug text not null,                               -- url/breadcrumb-safe handle
  description jsonb,                                -- {he,en}
  position int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists media_folders_parent_idx on media_folders (parent_id);
-- Slug is unique WITHIN a parent (siblings can't collide). TWO partial unique
-- indexes are required because NULLs are DISTINCT in a Postgres unique index —
-- a plain unique on (parent_id, slug) would let multiple root folders share a
-- slug (parent_id NULL ≠ NULL). So: one index for non-root rows keyed on
-- (parent_id, slug), one for root rows keyed on (slug) where parent_id IS NULL.
create unique index if not exists media_folders_parent_slug_key
  on media_folders (parent_id, slug) where parent_id is not null;
create unique index if not exists media_folders_root_slug_key
  on media_folders (slug) where parent_id is null;

-- ── 2. Media assets (the central registry) ────────────────────────────────
-- One row per uploaded file. Keyed on (bucket, storage_path) so it maps 1:1 to
-- what lib/storage.ts resolves. Carries everything a premium library needs at
-- the asset level; per-size variants live in media_renditions (§3) and "where
-- used" in media_usages (§4).
create table if not exists media_assets (
  id uuid primary key default gen_random_uuid(),

  -- ── Location (multi-bucket + CDN future-proof) ──
  -- bucket defaults to the single 0001 'media' bucket; a second bucket (e.g.
  -- private docs, video) needs NO migration. storage_path is bucket-relative (matches
  -- the bare paths imageUrl() resolves). provider names the backend so a CDN /
  -- non-Supabase store can be added behind the same seam without a redesign.
  provider text not null default 'supabase',        -- supabase | s3 | cloudinary | external | ...
  bucket text not null default 'media',
  storage_path text not null,                       -- bucket-relative path (the join key to entities)
  external_url text,                                -- set only when provider='external' (e.g. legacy http asset)

  -- ── Bilingual metadata (SEO + a11y) ──
  alt jsonb not null default '{}'::jsonb,            -- {he,en} — image alt text
  title jsonb not null default '{}'::jsonb,          -- {he,en} — admin/display title
  caption jsonb not null default '{}'::jsonb,        -- {he,en} — optional caption/credit
  filename text,                                     -- original upload filename (search/display)

  -- ── Technical attributes ──
  mime_type text,                                    -- image/jpeg, image/webp, video/mp4, application/pdf, ...
  kind text not null default 'image',                -- image | video | document | audio | other (coarse type)
  size_bytes bigint,                                 -- file size
  width int,                                         -- intrinsic px (image/video)
  height int,
  duration_ms int,                                   -- video/audio length (null for images)
  checksum text,                                     -- content hash (e.g. sha256/md5 hex) for DEDUPE

  -- ── Crop / responsive hints ──
  -- focal point (0..1 of width/height) drives art-direction/object-position so
  -- responsive crops keep the subject centered without re-uploading.
  focal_x numeric(5,4),                              -- 0.0000 .. 1.0000
  focal_y numeric(5,4),

  -- ── Organization ──
  folder_id uuid references media_folders(id) on delete set null,
  tags text[] not null default '{}',                 -- free-form tags (GIN-indexed)

  -- ── Lifecycle / audit (soft-delete = trash, not destroy) ──
  is_deleted boolean not null default false,         -- soft delete / trash
  deleted_at timestamptz,
  deleted_by uuid references auth.users(id) on delete set null,
  uploaded_by uuid references auth.users(id) on delete set null,

  metadata jsonb not null default '{}'::jsonb,       -- escape hatch (EXIF, source, color palette, ...)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- A physical asset is identified once by (provider, bucket, storage_path).
create unique index if not exists media_assets_location_key
  on media_assets (provider, bucket, storage_path);
create index if not exists media_assets_folder_idx   on media_assets (folder_id);
create index if not exists media_assets_kind_idx      on media_assets (kind);
create index if not exists media_assets_deleted_idx   on media_assets (is_deleted);
create index if not exists media_assets_created_idx   on media_assets (created_at desc);
create index if not exists media_assets_tags_idx      on media_assets using gin (tags);
-- Dedupe lookups by content hash (partial: only rows that have one).
create index if not exists media_assets_checksum_idx  on media_assets (checksum) where checksum is not null;

-- ── 3. Renditions (thumb / responsive / format variants) ──────────────────
-- Derived files for one source asset (thumbnail, responsive widths, webp/avif).
-- Kept as a child table (1→many) so generation can be wired later WITHOUT
-- touching media_assets. A premium library always grows these; the table is
-- cheap to create now and avoids a future redesign.
create table if not exists media_renditions (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references media_assets(id) on delete cascade,
  variant text not null,                             -- thumb | sm | md | lg | webp | avif | square | ...
  bucket text not null default 'media',
  storage_path text not null,
  mime_type text,
  width int,
  height int,
  size_bytes bigint,
  created_at timestamptz not null default now()
);
create index if not exists media_renditions_asset_idx on media_renditions (asset_id);
-- One rendition per (asset, variant).
create unique index if not exists media_renditions_asset_variant_key
  on media_renditions (asset_id, variant);

-- ── 4. Usage tracking ("where is this asset used?" → safe delete) ─────────
-- Loose-coupling registry: which entity rows reference an asset, in which field.
-- entity_table + entity_id is a SOFT reference (no FK — it must point at many
-- different tables), so this never blocks deleting an entity and never imposes
-- a hard dependency on the existing text columns. The CMS populates/refreshes
-- this on save; deletion checks it ("used in 3 places — replace or detach?").
create table if not exists media_usages (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references media_assets(id) on delete cascade,
  entity_table text not null,                        -- 'products' | 'hero_slides' | 'pages' | ...
  entity_id uuid not null,                           -- soft ref (no FK — points at varied tables)
  field text not null default 'image_path',          -- which column/role uses it (image_path, cover_path, seo.ogImage, ...)
  position int not null default 0,                    -- ADVISORY sort key, for an entity+field that holds an ORDERED list of assets.
                                                     -- Existing galleries order via their OWN table (e.g. product_images.position),
                                                     -- which stays AUTHORITATIVE; this exists so a future media-centric ordered
                                                     -- field needs NO ALTER. Not part of the natural key below.
  created_at timestamptz not null default now()
);
create index if not exists media_usages_asset_idx  on media_usages (asset_id);
create index if not exists media_usages_entity_idx on media_usages (entity_table, entity_id);
-- A given asset is recorded ONCE per (entity row, field).
create unique index if not exists media_usages_unique
  on media_usages (asset_id, entity_table, entity_id, field);

-- ── 5. CHECK / data-integrity constraints (idempotent via pg_constraint) ──
do $$
begin
  -- folder slug format (mirrors 0003 slug rule)
  if not exists (select 1 from pg_constraint where conname = 'media_folders_slug_format') then
    alter table media_folders add constraint media_folders_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
  -- a folder cannot be its own parent (cheap guard against 1-level cycles)
  if not exists (select 1 from pg_constraint where conname = 'media_folders_no_self_parent') then
    alter table media_folders add constraint media_folders_no_self_parent
      check (parent_id is null or parent_id <> id);
  end if;

  -- coarse media kind domain
  if not exists (select 1 from pg_constraint where conname = 'media_assets_kind_check') then
    alter table media_assets add constraint media_assets_kind_check
      check (kind in ('image','video','document','audio','other'));
  end if;
  -- provider domain (extensible — add a value here when a new backend is added)
  if not exists (select 1 from pg_constraint where conname = 'media_assets_provider_check') then
    alter table media_assets add constraint media_assets_provider_check
      check (provider in ('supabase','s3','cloudinary','external'));
  end if;
  -- focal point bounds (0..1)
  if not exists (select 1 from pg_constraint where conname = 'media_assets_focal_bounds') then
    alter table media_assets add constraint media_assets_focal_bounds
      check (
        (focal_x is null or (focal_x >= 0 and focal_x <= 1)) and
        (focal_y is null or (focal_y >= 0 and focal_y <= 1))
      );
  end if;
  -- non-negative measures
  if not exists (select 1 from pg_constraint where conname = 'media_assets_nonneg') then
    alter table media_assets add constraint media_assets_nonneg
      check (
        (size_bytes is null or size_bytes >= 0) and
        (width  is null or width  >= 0) and
        (height is null or height >= 0)
      );
  end if;
end $$;

-- ── 6. updated_at triggers ────────────────────────────────────────────────
do $$
declare t text;
begin
  foreach t in array array['media_folders','media_assets'] loop
    execute format('drop trigger if exists %I_set_updated_at on %I;', t, t);
    execute format('create trigger %I_set_updated_at before update on %I for each row execute function set_updated_at();', t, t);
  end loop;
end $$;

-- ── 7. RLS: public read on all media tables; writes service-role only ──────
-- DESIGN ASSUMPTION (documented): all media metadata (alt/title/caption) AND the
-- media_usages "where-used" map are PUBLIC-READ, consistent with the whole schema's
-- public-read model (these assets back public storefront content anyway). If
-- granular media permissions are ever needed, tighten these `using(true)` SELECT
-- policies then — that's an additive POLICY change, never a schema change.
do $$
declare t text;
begin
  foreach t in array array[
    'media_folders','media_assets','media_renditions','media_usages'
  ] loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "public read %s" on %I;', t, t);
    execute format('create policy "public read %s" on %I for select using (true);', t, t);
  end loop;
end $$;

-- ── 8. SAFE, GUARDED backfill: register existing REAL storage paths ───────
-- Scans every entity text-path column AND the seo->>'ogImage' jsonb path, and
-- registers each DISTINCT bucket-relative storage path as a media_assets row.
-- Hard guards (applied uniformly in the `clean` CTE):
--   * path is not null / not blank
--   * path is NOT an absolute http(s) URL (the current seed uses Unsplash URLs
--     — those are external, not bucket files, so they are SKIPPED)
--   * path is NOT a blob:/data: client preview
--   * strip LEADING slashes only — EXACTLY like imageUrl()'s replace(/^\/+/,'')
--     (lib/storage.ts) — so the registered storage_path matches the value the
--     storefront/CMS later looks up. Trailing slashes are preserved on purpose.
--   * ON CONFLICT (provider,bucket,storage_path) DO NOTHING → re-runnable, never
--     duplicates, never clobbers admin-edited metadata.
-- With the current seed (all-Unsplash absolute URLs + a null defaultOgImage)
-- this inserts ~0 rows. Once real uploads land in the bucket, re-running this
-- registers any stragglers the CMS upload flow didn't already register. The
-- default bucket matches 0001.
with paths as (
  -- direct text path columns (0001/0003/0004/0005)
  select image_path   as p from categories
  union all select image_path   from products
  union all select storage_path from product_images
  union all select image_path   from collections
  union all select cover_path   from blog_posts
  union all select image_path   from hero_slides
  union all select image_path   from instagram_posts
  union all select image_path   from shop_by_look
  union all select image_path   from ugc_posts
  union all select image_path   from promo_banners
  union all select cover_path   from pages
  union all select swatch_path  from fabric_colors
  -- per-entity banner images (banner_path, added in 0003) — distinct from cover
  union all select banner_path  from categories
  union all select banner_path  from collections
  union all select banner_path  from blog_posts
  union all select banner_path  from pages
  -- integrated-SEO ogImage paths (seo jsonb, added in 0003). A stored ogImage
  -- path becomes a managed asset; absolute/null values are filtered by `clean`.
  union all select seo->>'ogImage' from products
  union all select seo->>'ogImage' from categories
  union all select seo->>'ogImage' from collections
  union all select seo->>'ogImage' from blog_posts
  union all select seo->>'ogImage' from pages
),
clean as (
  select distinct trim(leading '/' from p) as storage_path
  from paths
  where p is not null
    and length(trim(p)) > 0
    and p !~* '^(https?|blob|data):'   -- skip absolute URLs + client-preview blobs
)
insert into media_assets (provider, bucket, storage_path, kind)
select 'supabase', 'media', storage_path, 'image'
from clean
on conflict (provider, bucket, storage_path) do nothing;

-- ── 8b. SAFE, GUARDED backfill: populate media_usages ("where used") ──────
-- For every registered asset, record where it is consumed so safe-delete works
-- immediately. Each source column (and seo.ogImage) is normalized IDENTICALLY to
-- §8, then joined to media_assets on (provider,bucket,storage_path) so only rows
-- that actually registered (real bucket paths) get a usage row. entity_id is the
-- uuid PK of the consuming row; field names the column/role. ON CONFLICT on the
-- natural key (media_usages_unique) makes it re-runnable and non-duplicating.
-- With the current all-Unsplash seed this inserts ~0 rows (no asset registered).
with usage_src as (
  select 'categories'::text     as entity_table, id as entity_id, 'image_path'::text   as field, image_path        as p from categories
  union all select 'products',        id, 'image_path',   image_path        from products
  union all select 'product_images',  id, 'storage_path', storage_path      from product_images
  union all select 'collections',     id, 'image_path',   image_path        from collections
  union all select 'blog_posts',      id, 'cover_path',    cover_path        from blog_posts
  union all select 'hero_slides',     id, 'image_path',   image_path        from hero_slides
  union all select 'instagram_posts', id, 'image_path',   image_path        from instagram_posts
  union all select 'shop_by_look',    id, 'image_path',   image_path        from shop_by_look
  union all select 'ugc_posts',       id, 'image_path',   image_path        from ugc_posts
  union all select 'promo_banners',   id, 'image_path',   image_path        from promo_banners
  union all select 'pages',           id, 'cover_path',    cover_path        from pages
  union all select 'fabric_colors',   id, 'swatch_path',  swatch_path       from fabric_colors
  -- per-entity banner images (field='banner_path', distinct from cover)
  union all select 'categories',   id, 'banner_path', banner_path from categories
  union all select 'collections',  id, 'banner_path', banner_path from collections
  union all select 'blog_posts',   id, 'banner_path', banner_path from blog_posts
  union all select 'pages',        id, 'banner_path', banner_path from pages
  -- integrated-SEO ogImage usage (jsonb path → field='seo.ogImage')
  union all select 'products',     id, 'seo.ogImage', seo->>'ogImage' from products
  union all select 'categories',   id, 'seo.ogImage', seo->>'ogImage' from categories
  union all select 'collections',  id, 'seo.ogImage', seo->>'ogImage' from collections
  union all select 'blog_posts',   id, 'seo.ogImage', seo->>'ogImage' from blog_posts
  union all select 'pages',        id, 'seo.ogImage', seo->>'ogImage' from pages
),
usage_clean as (
  select entity_table, entity_id, field, trim(leading '/' from p) as storage_path
  from usage_src
  where p is not null
    and length(trim(p)) > 0
    and p !~* '^(https?|blob|data):'
)
insert into media_usages (asset_id, entity_table, entity_id, field)
select a.id, u.entity_table, u.entity_id, u.field
from usage_clean u
join media_assets a
  on a.provider = 'supabase'
 and a.bucket = 'media'
 and a.storage_path = u.storage_path
on conflict (asset_id, entity_table, entity_id, field) do nothing;

-- ── 9. (Deferred, intentionally NOT done here) optional FK tightening ──────
-- When the CMS is ready to hard-link entities to assets, add NULLABLE FK columns
-- additively, e.g.:
--   alter table products add column if not exists image_asset_id uuid
--     references media_assets(id) on delete set null;
-- then backfill by matching products.image_path → media_assets.storage_path
-- (the unique media_assets_location_key makes that join deterministic).
-- The text columns stay as the source of truth until then, so the storefront is
-- never broken by this migration. No redesign required — this file already
-- supports both the loose (path) and tight (FK) coupling models.
--
-- CMS CONTRACT (loose coupling is by-value, so it can drift):
--   The CMS write layer OWNS media_usages — it must refresh usage rows on every
--   save (insert the new (asset,entity,field), delete the unlinked one) and treat
--   media_usages as ADVISORY on delete (warn "used in N places", prefer the
--   is_deleted soft-delete/trash path) rather than a hard DB block. seo.ogImage
--   cannot be FK'd (it's a jsonb key), so field='seo.ogImage' usage rows are the
--   permanent tracking mechanism for OG images.
