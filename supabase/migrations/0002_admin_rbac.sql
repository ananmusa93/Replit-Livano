-- LivanoHome — Admin auth + RBAC (Phase 0)
-- ONE Supabase project / ONE Postgres DB powers BOTH the public storefront and
-- the admin CMS. This migration adds the admin/staff account layer.
--
-- Roles exposed now: 'owner' | 'admin'. profiles.role is free TEXT so future
-- scoped roles (order_manager, catalog_editor, ...) need NO migration — the app
-- gates on capabilities (lib/config/permissions.ts), not on the role string.
--
-- Content writes stay SERVICE-ROLE only (see 0001). The admin app mutates via
-- the server-only service-role client; profiles.role gates WHO may call it.
--
-- Run AFTER 0001_init.sql. Additive + idempotent (safe to re-run).

create extension if not exists pgcrypto;

-- ── Profiles (admin / staff accounts; mirrors auth.users) ──────
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  -- Secure by default: a profile is NON-privileged ('pending') and INACTIVE
  -- until the Owner explicitly assigns a real role. 'owner' | 'admin' | 'pending'
  -- (free TEXT, extensible; the app gates on capabilities, not the string).
  role text not null default 'pending',
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists profiles_role_idx on profiles (role);

-- Idempotent: re-align defaults even on a DB created by an earlier 0002.
alter table profiles alter column role set default 'pending';
alter table profiles alter column is_active set default false;

-- updated_at trigger (set_updated_at() is defined in 0001_init.sql)
drop trigger if exists profiles_set_updated_at on profiles;
create trigger profiles_set_updated_at before update on profiles
  for each row execute function set_updated_at();

-- ── Auto-create a profile when an auth user is created ─────────
-- Reads full_name + role from the signup metadata (raw_user_meta_data).
-- SECURITY DEFINER + exception-guarded so it can NEVER block auth signup.
--
-- Secure by default: a user created WITH an explicit role (the Owner-driven
-- staff flow → metadata.role) is provisioned ACTIVE in that role. A bare
-- self-registration (no metadata) lands NON-privileged ('pending') and
-- INACTIVE — it gets zero capabilities (hasCapability() returns [] for unknown
-- roles) and fails is_admin_user(). Defense in depth: even if public sign-up is
-- ever left on, a stray account cannot reach the CMS until the Owner explicitly
-- assigns a role and activates it.
create or replace function handle_new_admin_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta_role text := nullif(new.raw_user_meta_data->>'role', '');
begin
  insert into public.profiles (id, email, full_name, role, is_active)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(meta_role, 'pending'),
    meta_role is not null   -- active only when a role was explicitly assigned
  )
  on conflict (id) do nothing;
  return new;
exception
  when others then
    return new; -- never block signup if profile creation fails
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_admin_user();

-- ── Helper: is the CURRENT request an active admin/owner? ──────
-- SECURITY DEFINER (owned by postgres → bypasses RLS, no policy recursion).
-- Available for future authenticated-write RLS on content tables (defense in
-- depth); the app currently writes via the service-role client.
create or replace function is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.is_active = true
      and p.role in ('owner', 'admin')
  );
$$;

-- ── RLS on profiles ───────────────────────────────────────────
-- A signed-in user reads ONLY their own profile (the session/role check uses
-- the user's anon-key session client). Listing all staff + any role/status
-- change goes through the SERVICE-ROLE client (bypasses RLS), so we add NO
-- update/insert/owner-read policies here — that keeps a user from self-promoting
-- and avoids policy recursion.
alter table profiles enable row level security;

drop policy if exists "profiles read own" on profiles;
create policy "profiles read own" on profiles
  for select using (auth.uid() = id);

-- ── First Owner ───────────────────────────────────────────────
-- A user created via Supabase → Authentication → Add user has no role metadata,
-- so the trigger above seeds it as 'pending' + inactive (secure default). This
-- statement promotes the founding Owner AND activates it (idempotent; no-op
-- until that user exists):
update public.profiles
  set role = 'owner', is_active = true
  where lower(email) = lower('ananmusa93@gmail.com');
