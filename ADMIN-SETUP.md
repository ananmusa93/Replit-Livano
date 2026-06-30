# Admin Setup — LivanoHome Website

How to bring the admin dashboard (`/admin`) online. Phase 0 = authentication,
roles, and the gated shell. Content/Orders/Customers modules ship in later phases.

> **Independence rule.** This website uses its **own, brand-new Supabase project**.
> It must **not** reuse the Livano Dashboard repo or connect to the Dashboard
> database. One Supabase project / one Postgres DB powers **both** the public
> storefront and this admin CMS — nothing else.

---

## What you get after this setup

- A dedicated admin login at **`/admin/login`** (separate from the storefront).
- The storefront stays on Hebrew `/` and English `/en` — unchanged.
- Two roles now — **Owner** and **Admin** — with a capability system underneath,
  so future scoped roles need no rebuild.
- All admin writes go through a **server-only service-role key** (never shipped to
  the browser).

---

## 1. Create the Supabase project

1. Go to <https://supabase.com> → **New project** (a fresh project — *not* the
   Dashboard's).
2. Region: **Ireland (eu-west-1)** (matches `.env.example`).
3. Save the database password somewhere safe.

---

## 2. Run the migrations + seed (SQL Editor)

In **Supabase → SQL Editor**, run these **in order**. Each is idempotent (safe to
re-run).

1. `supabase/migrations/0001_init.sql` — storefront schema (14 content tables, RLS
   "public read", the single public **`media`** storage bucket — one bucket for
   all website images — bilingual `product_images.caption`, `set_updated_at()`).
2. `supabase/migrations/0002_admin_rbac.sql` — `profiles` table, the auto-create
   trigger, `is_admin_user()`, RLS, and the "promote Owner" statement.
3. `supabase/migrations/0003_cms_seo_pages.sql` — integrated SEO (`seo` jsonb +
   `noindex`) on products/categories/collections/blog_posts, an optional per-entity
   `banner_path` (a wide hero banner distinct from the cover/thumbnail) on
   categories/collections/blog_posts/pages, category tree (`parent_id`), blog
   category + read-time, the `pages` table (static/landing/home), `redirects`,
   authorship columns, slug/status/rating CHECKs, and the global `settings` seeds
   (`seo_defaults`, `brand`, `commerce`).
4. `supabase/migrations/0004_home_cms.sql` — Home-page CMS: featured flags on
   products/collections/categories, `promo_banners`, timestamps + scheduling on
   the home-section tables, and the singleton Home page row (section registry).
5. `supabase/migrations/0005_configurator.sql` — configurator + rich PDP schema
   (option_groups/options, fabric master library + per-product availability,
   product tabs/reviews/FAQ/related, PDP head columns). Created inert.
6. `supabase/migrations/0006_media_library.sql` — Media Library foundation: a
   central media registry (`media_assets`, keyed by `(provider, bucket,
   storage_path)`, default bucket **`media`**), `media_folders` (tree),
   `media_renditions` (thumb/responsive/WebP variants), and `media_usages`
   ("where used" → safe delete; tracks each image's role per entity, incl.
   `image_path`/`cover_path`/`banner_path`/`seo.ogImage`). Loosely coupled —
   **no FKs on existing image columns**; a guarded backfill registers only real
   bucket paths (≈0 rows against the all-Unsplash seed). Created inert.
7. `supabase/migrations/0007_admin_secure_defaults.sql` — secure-by-default
   realignment of `profiles` (non-privileged, inactive on signup unless the Owner
   provisions a role). Additive catch-up.
8. `supabase/migrations/0008_grant_api_roles.sql` — grants table privileges to the
   API roles (fixes "permission denied for table …" on both the storefront `anon`
   reads and the admin service-role). **Required** for any data to load.
9. `supabase/migrations/0009_admin_spine.sql` — widens the publish-status domain on
   `products` + `blog_posts` to include `archived` (the admin draft/published/archived
   lifecycle). **Required** for the Products editor's status control.
10. `supabase/migrations/0010_product_discount_type.sql` — adds `discount_type`
    (`percentage` | `fixed`) + `discount_value` to `products` and backfills the legacy
    `discount_pct`. **Required to create or edit products in the admin** — the
    Products editor writes `discount_type`/`discount_value` on every save, so a DB
    missing this migration rejects all product saves (not just discount changes).
11. `supabase/migrations/0011_product_collections.sql` — adds the `product_collections`
    join table (a product can belong to many collections, like categories) + a
    future-ready `position` on both product join tables. **Required to save products**
    once the catalog enhancement is deployed — the Product editor writes collection
    links on every save. Additive; mirrors `product_categories` RLS/grants.
12. `supabase/migrations/0012_configurator_libraries.sql` — Configurator Engine
    global libraries (`size_engines`, `addons`; extends `fabric_catalogs` to the
    storefront shape with a `colors` jsonb array; `products.configurator` jsonb).
    **Required** for the Configurator admin modules + per-product configuration.
13. `supabase/migrations/0013_configurator_seed.sql` — seeds the bed size engine,
    the 5 fabric catalogs (with colours), and the 2 add-ons, then backfills
    `products.configurator` — so the storefront rebuilds the **identical** default
    configurator from the DB (zero visual change). Run after 0012.
14. `supabase/migrations/0014_product_info.sql` — Product Information Engine:
    extends `product_tabs` (`bullets`, `image_path`, `show_dimensions`), adds
    `product_info_templates`, seeds a Bed Template. **Required** for authoring
    per-product information tabs + templates.
15. `supabase/migrations/0015_site_settings.sql` — the `site_settings` singleton
    (editable brand / contact / social / commerce + site-wide SEO defaults), RLS
    public-read. **Required** for the Settings + global-SEO admin.
16. `supabase/migrations/0016_orders.sql` — `orders` + `order_items` (immutable
    checkout snapshot), `order_number` `LV-YYYY-NNNNN` via sequence + trigger,
    **RLS-private** (service-role only). **Required** for checkout order capture +
    the Orders admin.
17. `supabase/migrations/0017_customers.sql` — `customers` (email-keyed CRM record)
    + `orders.customer_id` FK + a backfill from existing orders. **Required** for
    the Customers CRM. Run after 0016.
18. `supabase/migrations/0018_review_fields.sql` — adds `email` + `city` to
    `product_reviews` (review author contact + location). Run after 0017.
19. `supabase/migrations/0019_review_moderation.sql` — review moderation: a 3-state
    `status` (pending/approved/rejected, CHECK-constrained) + `media` jsonb (pictures
    + video) on `product_reviews`; kept in sync with the legacy `is_visible` so the
    storefront public read is unchanged. Backfills existing visible reviews to
    `approved`. **Required** for the admin Reviews moderation. Run after 0018.
20. `supabase/migrations/0020_wishlists.sql` — `wishlist_items` (anonymous device-id
    keyed, nullable `customer_id` linked on identify). RLS-private (service-role only);
    the storefront syncs via a server action. **Required** for the admin Wishlist
    insights. Run after 0019.
21. `supabase/seed.sql` — *(optional but recommended)* fills the content tables so
    the storefront renders real data instead of the in-repo seed.

> Migrations **0003–0020** are additive and idempotent. The storefront read paths
> tolerate a not-yet-applied migration (they degrade gracefully), but the admin
> **write** paths (and order capture) require the matching migration — always run
> every numbered migration **in order, through the latest**, before using the CMS.
>
> Modules **shipped** (no further migration needed beyond the above): Products,
> Categories, Collections, Media, Blog, Pages, the Visual Builder (home + landing),
> the full Configurator (libraries → engine → per-product tab → info templates),
> Settings, SEO (sitemap/robots + editable global defaults), Orders, Customers,
> Reviews (moderation + media), Wishlist (insights), System (staff & roles), and
> Translations. The in-app **Staff** module (System)
> replaces "add staff via Supabase" — the Owner manages admins from `/admin/system`.

> After 0001, confirm **Storage → Buckets** shows a single public `media`
> bucket (one bucket for all website images). If not, create it (public) manually.

> **Image renditions (enterprise pipeline).** New uploads auto-generate optimized
> WebP variants (thumb/sm/md/lg) into `media/renditions/…` + `media_renditions`.
> To switch the storefront over to serving them: (1) in the admin **Media Library**
> picker click **Optimize** to backfill renditions for existing images, then (2) set
> `NEXT_PUBLIC_RENDITIONS_ENABLED=true` in the host env and redeploy. Leave it
> **off** until the backfill has run (otherwise pre-pipeline images would 404).
> No migration needed — `media_renditions` ships in 0006.

---

## 3. Lock down Auth (important)

In **Supabase → Authentication → Providers / Sign In**:

- Enable **Email** (email + password).
- **Disable public sign-ups.** Turn **OFF** "Allow new users to sign up."

  > Why this matters (defense in depth): the `0002` trigger is **secure by
  > default** — a self-registered user (no role metadata) gets a **non-privileged
  > `pending` + inactive** profile (zero capabilities, fails `is_admin_user()`),
  > so a stray sign-up cannot reach the CMS. Keeping public sign-up **off** is the
  > first line; the trigger default is the backstop. Staff are added only by the
  > Owner (via Supabase **Add user** now, and the in-app staff module in Phase 1),
  > who assigns the role + activation explicitly.

---

## 4. Create the Owner account

1. **Authentication → Users → Add user.**
2. Email: **`ananmusa93@gmail.com`** · set a password · enable **Auto Confirm
   User** (so no confirmation email is needed).
3. The trigger creates a matching `profiles` row as `pending` + **inactive**
   (secure default — a dashboard-created user carries no role metadata).
4. **Promote + activate the Owner.** The final statement in `0002` does this
   automatically — but only for users that already existed when it ran. Since you
   created the user *after* running `0002`, run this once in the SQL Editor:

   ```sql
   update public.profiles
     set role = 'owner', is_active = true
     where lower(email) = lower('ananmusa93@gmail.com');
   ```

   (Re-running all of `0002` also works — it's idempotent.)

5. Verify:

   ```sql
   select email, role, is_active from public.profiles;
   ```

   You should see `ananmusa93@gmail.com | owner | true`.

---

## 5. Set environment variables

Copy `.env.example` → `.env.local` and fill in all three Supabase values
(**Supabase → Project Settings → API**):

```dotenv
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
SUPABASE_SERVICE_ROLE_KEY=<service role secret key>
```

- `SUPABASE_SERVICE_ROLE_KEY` is **server-only** — never put it in a
  `NEXT_PUBLIC_*` variable and never reference it in client code. It bypasses RLS.
- `.env.local` is gitignored — it is never committed.
- On Vercel, set the same three vars in **Project → Settings → Environment
  Variables** (the service-role key as a normal, non-public env var).

---

## 6. Verify locally

```bash
npm install
npm run dev
```

- Visit **`/admin`** while signed out → you are redirected to **`/admin/login`**.
- Sign in with the Owner email + password → you land on the admin overview, which
  shows your name, role **Owner**, and the module roadmap.
- Visit **`/`** and **`/en`** → storefront renders normally (no regression).
- If the Supabase env vars are missing, `/admin/login` shows a setup notice instead
  of a dead form, and the storefront falls back to in-repo seed data.

> Do **not** deploy until you've verified the above locally.

---

## Roles & capabilities (reference)

| Role  | Hebrew  | Can do |
|-------|---------|--------|
| Owner | בעלים   | Everything — incl. staff management & billing (owner-only). |
| Admin | מנהל    | Content, products, orders, customers, media, SEO, translations. **Not** owner-only settings. |

Roles are stored as free **TEXT** in `profiles.role`. The app **never** gates on
the role string directly — it gates on **capabilities**
(`lib/config/permissions.ts`). To add a scoped role later (e.g. `order_manager`),
map its capabilities in that file — **no database migration required**.

---

## Security checklist

- [ ] Public sign-ups **disabled** in Supabase Auth.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` only in server env (never `NEXT_PUBLIC_*`).
- [ ] Owner verified as `role = 'owner'`, `is_active = true`.
- [ ] `.env.local` not committed; Vercel env vars set for production.
- [ ] This project is fully separate from the Livano Dashboard (own repo, own DB).
