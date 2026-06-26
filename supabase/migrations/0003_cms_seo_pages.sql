-- LivanoHome Storefront — 0003: CMS + integrated SEO + Pages foundation
-- ---------------------------------------------------------------------------
-- Goal: make every content type fully manageable from the dashboard with
-- Yoast-style SEO baked INTO each entity (not a separate module), plus a real
-- `pages` table for static/landing/home pages, redirects, and global settings.
--
-- Design notes
--   * SEO model = hybrid: `slug` stays a real column; everything else lives in a
--     single `seo jsonb` per entity; `noindex` is promoted to a real boolean
--     because the sitemap/robots must filter on it cheaply.
--       seo shape: { metaTitle{he,en}, metaDescription{he,en},
--                    ogTitle{he,en}, ogDescription{he,en},
--                    ogImage, canonical, nofollow }
--   * Bilingual content stays jsonb {he,en} (matches 0001).
--   * Public read via RLS using(true); writes are service-role only (no write
--     policies) — same model as 0001. The admin CMS writes via the service-role
--     client, which bypasses RLS.
--   * Fully idempotent (safe to re-run): add-column-if-not-exists, create-if-
--     not-exists, pg_constraint guards for CHECKs/FKs, ON CONFLICT seeds,
--     guarded backfills.
--
-- Run AFTER 0001_init.sql and 0002_admin_rbac.sql. Reuses set_updated_at().
-- ===========================================================================

-- ── 1. Integrated SEO on the existing content entities ────────────────────
-- One jsonb bag per entity + a real noindex boolean the sitemap can filter on.
alter table products    add column if not exists seo jsonb not null default '{}'::jsonb;
alter table products    add column if not exists noindex boolean not null default false;
alter table categories  add column if not exists seo jsonb not null default '{}'::jsonb;
alter table categories  add column if not exists noindex boolean not null default false;
alter table collections add column if not exists seo jsonb not null default '{}'::jsonb;
alter table collections add column if not exists noindex boolean not null default false;
alter table blog_posts  add column if not exists seo jsonb not null default '{}'::jsonb;
alter table blog_posts  add column if not exists noindex boolean not null default false;

-- ── 1b. Per-entity banner image (distinct from the cover/thumbnail) ───────
-- A cover/thumbnail already exists per entity (categories/collections.image_path,
-- blog_posts/pages.cover_path). banner_path is an OPTIONAL wide hero banner for
-- the entity's OWN landing/detail page — separate from the cover used in grids.
-- Nullable (entities without a banner leave it null); tracked in the media
-- registry (0006) as field='banner_path'. pages.banner_path lives in its CREATE
-- TABLE below (§5).
alter table categories  add column if not exists banner_path text;
alter table collections add column if not exists banner_path text;
alter table blog_posts  add column if not exists banner_path text;

-- ── 2. Category tree (nestable categories for the CMS) ────────────────────
alter table categories add column if not exists parent_id uuid
  references categories(id) on delete set null;
create index if not exists categories_parent_idx on categories (parent_id);

-- ── 3. Blog: category + read time (currently hardcoded in the renderer) ───
alter table blog_posts add column if not exists category jsonb;     -- {he,en}
alter table blog_posts add column if not exists read_minutes int;

-- One-time, guarded backfill of the 3 seeded posts (mirrors the hardcoded
-- values in the storefront). `category is null` guard => never clobbers an
-- admin edit and is safe to re-run.
update blog_posts
  set category = '{"he":"עיצוב פנים","en":"Interior Design"}'::jsonb, read_minutes = 4
  where slug = 'style-tv-unit' and category is null;
update blog_posts
  set category = '{"he":"טרנדים","en":"Trends"}'::jsonb, read_minutes = 5
  where slug = 'cozy-modern-decor' and category is null;
update blog_posts
  set category = '{"he":"מדריך קנייה","en":"Buying Guides"}'::jsonb, read_minutes = 4
  where slug = 'small-bedroom-ideas' and category is null;

-- ── 4. Authorship (who created/last edited) on the catalog entities ───────
alter table products    add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table products    add column if not exists updated_by uuid references auth.users(id) on delete set null;
alter table categories  add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table categories  add column if not exists updated_by uuid references auth.users(id) on delete set null;
alter table collections add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table collections add column if not exists updated_by uuid references auth.users(id) on delete set null;
alter table blog_posts  add column if not exists created_by uuid references auth.users(id) on delete set null;
alter table blog_posts  add column if not exists updated_by uuid references auth.users(id) on delete set null;

-- ── 5. Pages (static / landing / home) ────────────────────────────────────
-- One table drives About/Contact/FAQ/Legal (kind='static'), marketing landing
-- pages (kind='landing'), and the singleton Home page (kind='home'). SEO is
-- integrated (seo jsonb + noindex) exactly like the catalog entities.
create table if not exists pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null default 'static',          -- static | home | landing
  title jsonb not null,                          -- {he,en}
  excerpt jsonb,                                 -- {he,en}
  content jsonb,                                 -- structured bilingual body / section registry
  cover_path text,                               -- cover/thumbnail (grids, cards, social)
  banner_path text,                              -- optional wide hero banner for this page (distinct from cover)
  seo jsonb not null default '{}'::jsonb,
  noindex boolean not null default false,
  status text not null default 'draft',          -- draft | published | archived
  is_system boolean not null default false,      -- system pages can't be deleted in the CMS
  position int not null default 0,
  published_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Enforce a single Home page at the DB layer.
create unique index if not exists pages_one_home_idx on pages (kind) where kind = 'home';
create index if not exists pages_kind_idx   on pages (kind);
create index if not exists pages_status_idx on pages (status);

-- Idempotency guard: if `pages` already existed (created by an earlier run of
-- this migration before banner_path was added to the CREATE above), the
-- `create table if not exists` skipped and the new column was never applied.
-- Add it defensively so a re-run converges to the full schema and 0006's
-- backfill (which reads pages.banner_path) succeeds.
alter table pages add column if not exists banner_path text;

-- ── 6. Redirects (locale-agnostic from_path → to_path) ────────────────────
-- Lets the CMS preserve SEO when slugs change. from_path is locale-agnostic
-- (the app prepends the active locale); matched in middleware later.
create table if not exists redirects (
  id uuid primary key default gen_random_uuid(),
  from_path text not null unique,
  to_path text not null,
  status_code int not null default 301,          -- 301 | 302
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── 7. settings: timestamps + global config seeds ─────────────────────────
alter table settings add column if not exists created_at timestamptz not null default now();
alter table settings add column if not exists updated_at timestamptz not null default now();

-- Global SEO defaults (the ONE separate SEO page in the CMS). Site-wide
-- fallbacks + org info + analytics/verification placeholders + social.
insert into settings (key, value) values
('seo_defaults', '{
  "siteName": {"he":"ליבאנו הום","en":"LIVANO HOME"},
  "titleTemplate": {"he":"%s | ליבאנו הום","en":"%s | LIVANO HOME"},
  "defaultMetaTitle": {"he":"ליבאנו הום — ריהוט יוקרתי בעבודת יד","en":"LIVANO HOME — Handcrafted Luxury Furniture"},
  "defaultMetaDescription": {"he":"עיצובים יוקרתיים בעבודת יד, מותאמים אישית לבית שלכם.","en":"Handcrafted luxury designs, customized for your home."},
  "defaultOgImage": null,
  "twitterHandle": null,
  "robots": {"index": true, "follow": true},
  "organization": {
    "name": "LIVANO HOME",
    "email": "support@livanohome.co.il",
    "phone": "+972524463421",
    "sameAs": ["https://instagram.com/livanohome.il","https://facebook.com/livanohome","https://tiktok.com/@livanohome"]
  },
  "analytics": {"gaMeasurementId": null, "gtmId": null, "metaPixelId": null},
  "verification": {"google": null, "bing": null},
  "sitemap": {"enabled": true}
}'::jsonb)
on conflict (key) do nothing;

-- Brand (mirrors lib/config/site.ts — moved from code into the DB).
insert into settings (key, value) values
('brand', '{
  "name": "LIVANO HOME",
  "email": "support@livanohome.co.il",
  "phone": "+972524463421",
  "whatsapp": "972524463421",
  "location": {"he":"מבוסס בישראל","en":"Based in Israel"},
  "social": {
    "instagram": "https://instagram.com/livanohome.il",
    "facebook": "https://facebook.com/livanohome",
    "tiktok": "https://tiktok.com/@livanohome"
  }
}'::jsonb)
on conflict (key) do nothing;

-- Commerce (free-shipping threshold + flat fee, currency).
insert into settings (key, value) values
('commerce', '{
  "currency": "ILS",
  "freeShippingThreshold": 506,
  "shippingFee": 49
}'::jsonb)
on conflict (key) do nothing;

-- ── 8. CHECK / data-integrity constraints (idempotent via pg_constraint) ──
do $$
begin
  -- slug format: lowercase letters, digits, hyphen-separated (no leading/trailing/double hyphen)
  if not exists (select 1 from pg_constraint where conname = 'products_slug_format') then
    alter table products add constraint products_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'categories_slug_format') then
    alter table categories add constraint categories_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'collections_slug_format') then
    alter table collections add constraint collections_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'blog_posts_slug_format') then
    alter table blog_posts add constraint blog_posts_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;
  if not exists (select 1 from pg_constraint where conname = 'pages_slug_format') then
    alter table pages add constraint pages_slug_format
      check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  end if;

  -- status domains
  if not exists (select 1 from pg_constraint where conname = 'products_status_check') then
    alter table products add constraint products_status_check
      check (status in ('draft','published'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'blog_posts_status_check') then
    alter table blog_posts add constraint blog_posts_status_check
      check (status in ('draft','published'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'pages_status_check') then
    alter table pages add constraint pages_status_check
      check (status in ('draft','published','archived'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'pages_kind_check') then
    alter table pages add constraint pages_kind_check
      check (kind in ('static','home','landing'));
  end if;

  -- rating bounds
  if not exists (select 1 from pg_constraint where conname = 'products_rating_check') then
    alter table products add constraint products_rating_check
      check (rating >= 0 and rating <= 5);
  end if;

  -- redirect status code
  if not exists (select 1 from pg_constraint where conname = 'redirects_status_code_check') then
    alter table redirects add constraint redirects_status_code_check
      check (status_code in (301,302,307,308));
  end if;
end $$;

-- ── 9. updated_at triggers for the new/altered tables ─────────────────────
do $$
declare t text;
begin
  foreach t in array array['pages','redirects','settings'] loop
    execute format('drop trigger if exists %I_set_updated_at on %I;', t, t);
    execute format('create trigger %I_set_updated_at before update on %I for each row execute function set_updated_at();', t, t);
  end loop;
end $$;

-- ── 10. RLS: public read on the new tables; writes service-role only ──────
do $$
declare t text;
begin
  foreach t in array array['pages','redirects'] loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "public read %s" on %I;', t, t);
    execute format('create policy "public read %s" on %I for select using (true);', t, t);
  end loop;
end $$;

-- NOTE: the 8 static-page content rows (About/Contact/FAQ/Legal) are seeded in
-- the wiring slice (Slice 3/4), programmatically from lib/data/pages.ts and
-- verified against the live renderer. The storefront reads the in-repo seed
-- until then, so DB page bodies have no effect before wiring — seeding them
-- there (not here) keeps content accurate and avoids hand-transcription drift.
