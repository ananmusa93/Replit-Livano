-- LivanoHome Storefront — 0015: Site Settings (editable site config)
-- ---------------------------------------------------------------------------
-- Makes the previously-hardcoded site config (lib/config/site.ts) editable from
-- the admin. A SINGLETON table: exactly one row (id='global') holding the settings
-- as a jsonb blob. The storefront reader (lib/server/settings.ts getSiteSettings)
-- merges this over the in-repo DEFAULT_SITE_SETTINGS, so the site is unchanged
-- until a value is saved (and safe before this migration is applied).
--
-- Run AFTER 0014. Reuses set_updated_at(). Idempotent. RLS: public read (the
-- storefront reads it with the anon client), writes service-role only.
-- ===========================================================================

create table if not exists site_settings (
  id text primary key default 'global',
  data jsonb not null default '{}'::jsonb,   -- partial/full SiteSettings (merged over defaults)
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint site_settings_singleton check (id = 'global')
);

-- updated_at trigger
drop trigger if exists site_settings_set_updated_at on site_settings;
create trigger site_settings_set_updated_at before update on site_settings
  for each row execute function set_updated_at();

-- RLS: public read; writes service-role only (matches the other tables)
alter table site_settings enable row level security;
drop policy if exists "public read site_settings" on site_settings;
create policy "public read site_settings" on site_settings for select using (true);

grant select on site_settings to anon, authenticated;
grant all on site_settings to service_role;

-- Seed the singleton row (empty data → defaults apply; first save fills it).
insert into site_settings (id, data) values ('global', '{}'::jsonb)
on conflict (id) do nothing;
