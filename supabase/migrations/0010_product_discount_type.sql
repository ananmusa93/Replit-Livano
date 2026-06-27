-- LivanoHome Storefront — 0010: product discount type (percentage | fixed)
-- ---------------------------------------------------------------------------
-- Goal: let a product's discount be EITHER a percentage off the base price OR a
-- fixed currency (₪) amount off. Until now `products.discount_pct` (int) only
-- modelled a percentage. We add a small, explicit two-column model so the final
-- price calculation can follow the chosen type:
--
--   discount_type  text   'percentage' | 'fixed'   (NOT NULL, default 'percentage')
--   discount_value numeric(12,2)                    (nullable — null = no discount)
--
-- BACKWARD COMPATIBILITY / loose coupling (mirrors 0006's by-value model)
--   * `discount_pct` is KEPT (not dropped — migrations here are append-only and
--     a drop would risk any reader still on the old column). The app now writes
--     the unified columns AND keeps `discount_pct` truthful (it equals the
--     percent for a percentage discount, NULL for a fixed one), so the legacy
--     column never contradicts the new model.
--   * The app's price helper (lib/utils.ts::resolveDiscount) prefers
--     discount_value and only falls back to discount_pct for un-migrated/seed
--     rows — so reads are correct whether or not this migration has run yet.
--
-- Fully idempotent (add-column-if-not-exists + pg_constraint guards + guarded
-- backfill). Safe to re-run. Run AFTER 0009_admin_spine.sql.
-- ===========================================================================

alter table products add column if not exists discount_type  text not null default 'percentage';
alter table products add column if not exists discount_value numeric(12,2);

do $$
begin
  -- discount type domain
  if not exists (select 1 from pg_constraint where conname = 'products_discount_type_check') then
    alter table products add constraint products_discount_type_check
      check (discount_type in ('percentage','fixed'));
  end if;
  -- a discount value is never negative
  if not exists (select 1 from pg_constraint where conname = 'products_discount_value_nonneg') then
    alter table products add constraint products_discount_value_nonneg
      check (discount_value is null or discount_value >= 0);
  end if;
  -- a PERCENTAGE discount caps at 100; a FIXED discount has no upper bound here
  -- (it's clamped to the price at calculation time, not by the schema).
  if not exists (select 1 from pg_constraint where conname = 'products_discount_pct_bounds') then
    alter table products add constraint products_discount_pct_bounds
      check (discount_type <> 'percentage' or discount_value is null or discount_value <= 100);
  end if;
end $$;

-- Backfill: existing percentage discounts (discount_pct) → the unified value
-- column. discount_type already defaults to 'percentage', so these rows are
-- complete after this one statement. Guarded so re-running is a no-op.
update products
   set discount_value = discount_pct
 where discount_value is null
   and discount_pct is not null;
