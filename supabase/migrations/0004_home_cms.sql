-- LivanoHome Storefront — 0004: Home Page CMS + featured/curation + banners
-- ---------------------------------------------------------------------------
-- Goal: make the Home page fully dashboard-managed — featured categories /
-- collections / products, promotional banners, marketing sections, and a
-- reorder/toggle "section registry" for the page itself (the section ORDER is
-- currently hardcoded JSX in app/[locale]/page.tsx).
--
-- The Home page is stored as the singleton pages row (kind='home') created
-- here; its `content` carries the section registry + per-section toggles, so
-- the future Home editor reorders/hides sections without code changes.
--
-- Run AFTER 0003_cms_seo_pages.sql (depends on the `pages` table). Reuses
-- set_updated_at(). Fully idempotent.
-- ===========================================================================

-- ── 1. Curation flags: featured products / collections / categories ───────
alter table products    add column if not exists is_featured boolean not null default false;
alter table products    add column if not exists featured_position int not null default 0;
create index if not exists products_featured_idx on products (is_featured);

alter table collections add column if not exists is_featured boolean not null default false;
alter table collections add column if not exists is_visible  boolean not null default true;
create index if not exists collections_featured_idx on collections (is_featured);

alter table categories  add column if not exists is_featured boolean not null default false;
create index if not exists categories_featured_idx on categories (is_featured);

-- One-time, first-apply backfill: seed the existing best-sellers as the initial
-- "featured products" set. Guard = "no product is featured yet", so after the
-- admin curates the featured list this is a permanent no-op (won't re-flip).
update products
  set is_featured = true
  where is_best_seller = true
    and not exists (select 1 from products where is_featured = true);

-- ── 2. Promotional banners (home/shop/global slots) ───────────────────────
create table if not exists promo_banners (
  id uuid primary key default gen_random_uuid(),
  title jsonb,                                   -- {he,en}
  subtitle jsonb,                                -- {he,en}
  image_path text,
  href text,
  cta_label jsonb,                               -- {he,en}
  placement text not null default 'home',        -- home | shop | global
  position int not null default 0,
  is_visible boolean not null default true,
  starts_at timestamptz,                         -- optional scheduling window
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists promo_banners_placement_idx on promo_banners (placement);

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'promo_banners_placement_check') then
    alter table promo_banners add constraint promo_banners_placement_check
      check (placement in ('home','shop','global'));
  end if;
end $$;

-- ── 3. Timestamps + scheduling on the existing home-section tables ─────────
-- 0001 created these without created_at/updated_at; the CMS needs both (audit +
-- "recently changed"). Also add is_visible parity where it was missing, and a
-- scheduling window on announcements.
alter table hero_slides     add column if not exists created_at timestamptz not null default now();
alter table hero_slides     add column if not exists updated_at timestamptz not null default now();

alter table announcements   add column if not exists created_at timestamptz not null default now();
alter table announcements   add column if not exists updated_at timestamptz not null default now();
alter table announcements   add column if not exists starts_at timestamptz;
alter table announcements   add column if not exists ends_at   timestamptz;

alter table instagram_posts add column if not exists created_at timestamptz not null default now();
alter table instagram_posts add column if not exists updated_at timestamptz not null default now();
alter table instagram_posts add column if not exists is_visible boolean not null default true;

alter table shop_by_look    add column if not exists created_at timestamptz not null default now();
alter table shop_by_look    add column if not exists updated_at timestamptz not null default now();
alter table shop_by_look    add column if not exists is_visible boolean not null default true;

alter table look_hotspots   add column if not exists created_at timestamptz not null default now();
alter table look_hotspots   add column if not exists updated_at timestamptz not null default now();

alter table ugc_posts       add column if not exists created_at timestamptz not null default now();
alter table ugc_posts       add column if not exists updated_at timestamptz not null default now();

alter table testimonials    add column if not exists updated_at timestamptz not null default now();

-- updated_at triggers for the home-section tables.
do $$
declare t text;
begin
  foreach t in array array[
    'hero_slides','announcements','instagram_posts','shop_by_look',
    'look_hotspots','ugc_posts','testimonials','promo_banners'
  ] loop
    execute format('drop trigger if exists %I_set_updated_at on %I;', t, t);
    execute format('create trigger %I_set_updated_at before update on %I for each row execute function set_updated_at();', t, t);
  end loop;
end $$;

-- ── 4. RLS for the new table ──────────────────────────────────────────────
do $$
begin
  execute 'alter table promo_banners enable row level security';
  execute 'drop policy if exists "public read promo_banners" on promo_banners';
  execute 'create policy "public read promo_banners" on promo_banners for select using (true)';
end $$;

-- ── 5. Home page singleton row (section registry) ─────────────────────────
-- The Home page is a pages row (kind='home'). `content.sections` is the
-- reorderable/toggleable registry the future Home editor drives; the keys match
-- the home components (app/[locale]/page.tsx). Headings + brand-story copy are
-- filled during the Home-CMS wiring slice, where they're verified against the
-- renderer (kept out of this migration to avoid hand-transcription drift).
insert into pages (slug, kind, title, status, is_system, position, seo, content, published_at)
values (
  'home', 'home',
  '{"he":"דף הבית","en":"Home"}'::jsonb,
  'published', true, 0, '{}'::jsonb,
  '{
    "sections": [
      {"key":"hero",                "visible":true, "position":1},
      {"key":"announcement-bar",    "visible":true, "position":2},
      {"key":"community-ugc",       "visible":true, "position":3},
      {"key":"instagram-feed",      "visible":true, "position":4},
      {"key":"category-grid",       "visible":true, "position":5},
      {"key":"best-sellers",        "visible":true, "position":6},
      {"key":"shop-by-look",        "visible":true, "position":7},
      {"key":"collection-showcase", "visible":true, "position":8},
      {"key":"brand-story",         "visible":true, "position":9},
      {"key":"testimonials",        "visible":true, "position":10},
      {"key":"blog-preview",        "visible":true, "position":11}
    ]
  }'::jsonb,
  now()
)
on conflict (slug) do nothing;
