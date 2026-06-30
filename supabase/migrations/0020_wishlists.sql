-- LivanoHome Storefront — 0020: server-side wishlist (hybrid)
-- ---------------------------------------------------------------------------
-- Persists the (otherwise localStorage-only) wishlist server-side so the CMS can
-- see "all wishlisted products" + "who saved each". Hybrid + invisible to the
-- shopper:
--   * The storefront keeps working anonymously (no popup) — localStorage stays the
--     UX source of truth + restores on return.
--   * Every add/remove also syncs here, keyed by an anonymous DEVICE ID.
--   * customer_id is NULL for anonymous rows; when the visitor later identifies
--     (checkout today; contact/quote/newsletter/account later) the device's rows are
--     linked to that customer (set customer_id) — automatically, no prompt.
--
-- The CMS reads: anonymous popularity (group by product) + customer-linked wishlists.
-- RLS-private (service-role only); the storefront syncs via a server action.
--
-- Run AFTER 0019. Idempotent.
-- ===========================================================================

create table if not exists wishlist_items (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,                          -- anonymous per-device id (client-generated)
  product_id uuid not null references products(id) on delete cascade,
  customer_id uuid references customers(id) on delete set null,  -- set when the device is identified
  created_at timestamptz not null default now(),
  unique (device_id, product_id)
);

create index if not exists wishlist_items_product_idx on wishlist_items (product_id);
create index if not exists wishlist_items_customer_idx on wishlist_items (customer_id);
create index if not exists wishlist_items_device_idx on wishlist_items (device_id);

-- RLS: private. service-role only (storefront syncs via a server action).
alter table wishlist_items enable row level security;
-- (No policies → anon/authenticated denied. service_role bypasses RLS.)

grant all on wishlist_items to service_role;
