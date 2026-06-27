-- LivanoHome Storefront — 0011: product ↔ collection membership (+ ordering hooks)
-- ---------------------------------------------------------------------------
-- Goal: give Collections the SAME many-to-many membership model Categories already
-- have (product_categories, 0001), so a product can belong to MULTIPLE categories
-- AND multiple collections, with the Product Editor as the single source of truth.
--
--   product_collections (product_id, collection_id) — mirrors product_categories.
--
-- Future-ready ordering: a nullable-free `position` column on BOTH join tables so a
-- later "drag & drop ordering" feature (curate the order of products within a
-- category/collection) needs NO schema change — exactly the future-proofing the
-- Slice 3 enhancement brief asks for. Unused today (default 0).
--
-- Fully idempotent (create-if-not-exists, add-column-if-not-exists, guarded index).
-- Public-read RLS + service-role writes, identical to product_categories. Run AFTER
-- 0010. Additive — no behavior change until the Product Editor writes collection links.
-- ===========================================================================

-- ── product ↔ collection join (mirrors product_categories) ─────────────────
create table if not exists product_collections (
  product_id uuid not null references products(id) on delete cascade,
  collection_id uuid not null references collections(id) on delete cascade,
  position int not null default 0,
  primary key (product_id, collection_id)
);
create index if not exists product_collections_collection_idx on product_collections (collection_id);

-- ── Future-ready ordering on the existing category join (additive) ─────────
alter table product_categories add column if not exists position int not null default 0;

-- ── RLS: public read; writes are service-role only (no write policies) ─────
-- Identical posture to product_categories (0003 grants). The admin writes via the
-- service-role client, which bypasses RLS.
alter table product_collections enable row level security;
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'product_collections' and policyname = 'public read product_collections'
  ) then
    create policy "public read product_collections" on product_collections for select using (true);
  end if;
end $$;

-- Mirror the API-role grants every table got in 0008 (anon/authenticated read via
-- RLS; service_role full). SELECT is enough for the public storefront; the admin
-- uses service_role.
grant select on product_collections to anon, authenticated;
grant all on product_collections to service_role;
