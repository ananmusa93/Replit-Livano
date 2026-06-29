-- LivanoHome Storefront — 0017: Customers (admin CRM)
-- ---------------------------------------------------------------------------
-- Promotes the per-order inline customer snapshot (0016) into a real, accumulating
-- customer ENTITY, linked from orders. No storefront accounts/login in this slice —
-- this is the admin CRM record + the entity that customer accounts would later
-- attach to. RLS-private (service-role only), matching orders.
--
--   * customers — keyed by lowercased email; contact + admin notes. placeOrder
--     upserts it on every checkout (latest contact wins; admin notes preserved).
--   * orders.customer_id — nullable FK (set null on customer delete).
--   * Backfill: one customer per distinct order email (latest order's contact),
--     then links existing orders.
--
-- Run AFTER 0016. Reuses set_updated_at(). Idempotent.
-- ===========================================================================

-- ── 1. customers ───────────────────────────────────────────────────────────
create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,                         -- stored lowercased + trimmed
  name text,
  phone text,
  city text,
  country text,
  address text,
  notes text,                                         -- admin-only CRM notes
  accepts_marketing boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists customers_set_updated_at on customers;
create trigger customers_set_updated_at before update on customers
  for each row execute function set_updated_at();

create index if not exists customers_name_idx on customers (lower(name));

-- ── 2. orders.customer_id link ─────────────────────────────────────────────
alter table orders add column if not exists customer_id uuid references customers(id) on delete set null;
create index if not exists orders_customer_id_idx on orders (customer_id);

-- ── 3. Backfill customers from existing orders (latest contact per email) ───
insert into customers (email, name, phone, city, country, address)
select distinct on (lower(o.customer_email))
  lower(o.customer_email), o.customer_name, o.customer_phone, o.customer_city, o.customer_country, o.customer_address
from orders o
where o.customer_email is not null and o.customer_email <> ''
order by lower(o.customer_email), o.placed_at desc
on conflict (email) do nothing;

update orders o
set customer_id = c.id
from customers c
where c.email = lower(o.customer_email) and o.customer_id is null;

-- ── 4. RLS: private. service-role only (matches orders). ───────────────────
alter table customers enable row level security;
-- (No policies → anon/authenticated denied. service_role bypasses RLS.)

grant all on customers to service_role;
