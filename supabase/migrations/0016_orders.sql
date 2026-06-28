-- LivanoHome Storefront — 0016: Orders (transactional core)
-- ---------------------------------------------------------------------------
-- Captures storefront checkout into real records. Two tables holding an IMMUTABLE
-- snapshot (the same philosophy as the cart): order header + line items. Orders
-- are PRIVATE — RLS denies anon/authenticated entirely; the storefront places an
-- order through a server action using the SERVICE-ROLE client (validated
-- server-side), and the admin reads/manages via the service-role client +
-- capability gating (orders.view / orders.manage). No public read/insert policy.
--
-- Order number: LV-YYYY-NNNNN via a sequence + BEFORE INSERT trigger (server-
-- generated, collision-free — replaces the old client-side number).
--
-- Run AFTER 0015. Reuses set_updated_at(). Idempotent.
-- ===========================================================================

-- ── 1. Order-number sequence + generator ──────────────────────────────────
create sequence if not exists order_number_seq;

create or replace function gen_order_number() returns trigger as $$
begin
  if new.order_number is null or new.order_number = '' then
    new.order_number := 'LV-' || extract(year from now())::int || '-' ||
      lpad(nextval('order_number_seq')::text, 5, '0');
  end if;
  return new;
end;
$$ language plpgsql;

-- ── 2. orders (header) ─────────────────────────────────────────────────────
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique,                          -- set by the trigger
  status text not null default 'new',
  -- Customer snapshot (no FK — a Customers module + linkage is a later slice).
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  customer_country text,
  customer_city text not null,
  customer_address text not null,
  customer_note text,                                -- optional note from the shopper (future)
  locale text not null default 'he',
  payment_method text not null default 'cod',
  payment_status text not null default 'pending',
  subtotal numeric(12,2) not null default 0,
  shipping numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  currency text not null default 'ILS',
  has_price_on_request boolean not null default false,
  internal_note text,                                -- admin-only
  placed_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists orders_gen_number on orders;
create trigger orders_gen_number before insert on orders
  for each row execute function gen_order_number();

drop trigger if exists orders_set_updated_at on orders;
create trigger orders_set_updated_at before update on orders
  for each row execute function set_updated_at();

create index if not exists orders_status_idx on orders (status);
create index if not exists orders_placed_at_idx on orders (placed_at desc);
create index if not exists orders_email_idx on orders (lower(customer_email));

-- ── 3. order_items (immutable line snapshot) ───────────────────────────────
create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id text,                                   -- snapshot ref (no FK — survives product deletion)
  product_slug text,
  name jsonb not null,                               -- {he,en}
  image text,
  base_price numeric(12,2),
  discount_type text,
  discount_value numeric(12,2),
  quantity int not null default 1,
  unit_price numeric(12,2) not null default 0,       -- final per-unit (after discount + options); 0 if price-on-request
  line_total numeric(12,2) not null default 0,
  price_on_request boolean not null default false,
  config_summary jsonb,                              -- {he,en} pre-built configurator summary
  selections jsonb,                                  -- the configurator Selections snapshot
  position int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists order_items_order_id_idx on order_items (order_id);

-- ── 4. RLS: private. No anon/authenticated access; service-role only. ───────
alter table orders enable row level security;
alter table order_items enable row level security;
-- (No policies → anon/authenticated are denied. service_role bypasses RLS.)

grant all on orders, order_items to service_role;
grant usage, select on sequence order_number_seq to service_role;
