-- LivanoHome — Admin secure-by-default realignment (additive catch-up)
--
-- WHY THIS MIGRATION EXISTS
-- 0002_admin_rbac.sql was hardened AFTER it had already been applied to live
-- databases: profiles now default to a NON-privileged, INACTIVE state and the
-- signup trigger only provisions an ACTIVE role when the Owner explicitly passes
-- one in metadata (defense in depth behind "disable public sign-ups"). Rather
-- than rewrite applied history (re-running an edited 0002), this migration
-- carries ONLY the delta forward so an existing DB reaches the new secure state.
--
-- It introduces NO new table and NO new relationship — it only realigns column
-- DEFAULTS and replaces one function body. It is fully idempotent: running it on
-- a database that already has the hardened 0002 is a harmless no-op, and running
-- it on a fresh DB after the current 0002 is also a no-op.
--
-- It deliberately does NOT touch existing profile ROWS. Column-default changes
-- affect only future inserts, so current staff accounts keep their role/active
-- state — we never retroactively demote a real user. The founding Owner is
-- re-asserted active at the end (idempotent).
--
-- Run AFTER 0002_admin_rbac.sql (any version).

-- ── 1. Realign profile defaults to secure-by-default ───────────
alter table profiles alter column role set default 'pending';
alter table profiles alter column is_active set default false;

-- ── 2. Replace the signup trigger function with the hardened body ─
-- A user created WITH an explicit role (Owner-driven staff flow → metadata.role)
-- is provisioned ACTIVE in that role. A bare self-registration (no metadata)
-- lands 'pending' + inactive: zero capabilities, fails is_admin_user(), cannot
-- reach the CMS until the Owner assigns a role and activates it. SECURITY
-- DEFINER + exception-guarded so it can NEVER block auth signup.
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

-- Re-assert the trigger (idempotent; the existing trigger already points at the
-- function above, but this makes the migration self-contained).
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_admin_user();

-- ── 3. Ensure the founding Owner stays active ──────────────────
-- Idempotent; no-op until that user exists.
update public.profiles
  set role = 'owner', is_active = true
  where lower(email) = lower('ananmusa93@gmail.com');
