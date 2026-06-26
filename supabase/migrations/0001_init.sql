-- LivanoHome Storefront — Phase 1 schema
-- Bilingual content uses jsonb {he, en}. Public read via RLS; writes via service role / admin (later).
-- Run in Supabase SQL Editor. Safe to re-run (idempotent where practical).

create extension if not exists pgcrypto;

-- updated_at helper
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end; $$;

-- ── Categories ────────────────────────────────────────────────
create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null,
  image_path text,
  product_count int not null default 0,
  position int not null default 0,
  is_visible boolean not null default true,
  type text not null default 'item', -- item | room | brand
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists categories_position_idx on categories (position);

-- ── Products ──────────────────────────────────────────────────
create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name jsonb not null,
  description jsonb,
  image_path text,
  base_price numeric(12,2) not null default 0,
  discount_pct int,
  currency text not null default 'ILS',
  rating numeric(2,1) not null default 0,
  review_count int not null default 0,
  is_best_seller boolean not null default false,
  status text not null default 'published', -- draft | published
  delivery_days int,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists products_status_idx on products (status);
create index if not exists products_best_seller_idx on products (is_best_seller);

create table if not exists product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id) on delete cascade,
  storage_path text not null,
  alt jsonb,                                        -- {he,en} accessibility / SEO alt text
  caption jsonb not null default '{}'::jsonb,       -- {he,en} optional gallery caption/credit
  position int not null default 0
);
create index if not exists product_images_product_idx on product_images (product_id);

create table if not exists product_categories (
  product_id uuid not null references products(id) on delete cascade,
  category_id uuid not null references categories(id) on delete cascade,
  primary key (product_id, category_id)
);

-- ── Collections (Shop by room) ────────────────────────────────
create table if not exists collections (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title jsonb not null,
  image_path text,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ── Testimonials ──────────────────────────────────────────────
create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  rating int not null default 5,
  body jsonb not null,
  position int not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- ── Blog ──────────────────────────────────────────────────────
create table if not exists blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title jsonb not null,
  excerpt jsonb,
  body jsonb,
  cover_path text,
  status text not null default 'published',
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists blog_published_idx on blog_posts (published_at desc);

-- ── Homepage content ──────────────────────────────────────────
create table if not exists hero_slides (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  headline jsonb not null,
  subhead jsonb,
  cta_primary jsonb,
  cta_secondary jsonb,
  position int not null default 0,
  is_visible boolean not null default true
);

create table if not exists announcements (
  id uuid primary key default gen_random_uuid(),
  text jsonb not null,
  position int not null default 0,
  is_visible boolean not null default true
);

create table if not exists instagram_posts (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  href text,
  position int not null default 0
);

create table if not exists shop_by_look (
  id uuid primary key default gen_random_uuid(),
  title jsonb not null,
  image_path text not null,
  position int not null default 0
);

create table if not exists look_hotspots (
  id uuid primary key default gen_random_uuid(),
  look_id uuid not null references shop_by_look(id) on delete cascade,
  x_pct numeric(5,2) not null,
  y_pct numeric(5,2) not null,
  product_id uuid references products(id) on delete set null
);

create table if not exists ugc_posts (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  author text,
  rating int not null default 5,
  position int not null default 0,
  is_visible boolean not null default true
);

create table if not exists settings (
  key text primary key,
  value jsonb not null
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['categories','products','collections','blog_posts'] loop
    execute format('drop trigger if exists %I_set_updated_at on %I;', t, t);
    execute format('create trigger %I_set_updated_at before update on %I for each row execute function set_updated_at();', t, t);
  end loop;
end $$;

-- ── RLS: public read on content; writes via service role only ──
do $$
declare t text;
begin
  foreach t in array array[
    'categories','products','product_images','product_categories','collections',
    'testimonials','blog_posts','hero_slides','announcements','instagram_posts',
    'shop_by_look','look_hotspots','ugc_posts','settings'
  ] loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "public read %s" on %I;', t, t);
    execute format('create policy "public read %s" on %I for select using (true);', t, t);
  end loop;
end $$;

-- ── Storage bucket: single 'media' bucket for ALL website images ─
-- One public bucket holds product, category, collection, home, blog, page and
-- OG images. The media registry (0006) is bucket-agnostic, so adding a second
-- bucket (e.g. private docs/video) later needs NO migration.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;
