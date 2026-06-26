# LivanoHome — Storefront Project Memory

> Project instructions and living documentation for the **LivanoHome custom e-commerce storefront**.
> Read this first in every session. Keep the **Change Log** at the bottom up to date.

---

## 1. Project Overview

LivanoHome is a **premium / custom furniture brand** (Israel). We are rebuilding its
customer-facing website as a **completely custom-coded e-commerce platform**, replacing the
current WordPress + WooCommerce site (too many plugins, slow, hard to customize/scale/maintain).

- **Keep** the existing premium, elegant, lifestyle-oriented visual direction.
- **Improve** performance, flexibility, customization, scalability, and SEO.
- Borrow UX best-practices from Restoration Hardware, West Elm, Crate & Barrel, CB2, Castlery,
  Article, BoConcept, Pottery Barn.
- The site is **primarily a storefront + order-collection system**; operational fulfillment lives
  in a separate platform (the Livano Dashboard) that orders will eventually sync to via API.

**This repository is independent** from the Livano Dashboard repo and its database.

### Current phase
**Phase 1 — Testing.** Validate architecture, deployment, bilingual + RTL, product structure,
image management, SEO, and performance by building the **Homepage** end-to-end. No business
features yet (no cart/checkout/orders/payments/WhatsApp/AI — see §8).

---

## 2. Tech Stack (decided)

| Area | Choice |
|---|---|
| Framework | **Next.js 14 (App Router)** + **TypeScript** |
| Styling | **Tailwind CSS** (design tokens in `tailwind.config.ts`) |
| i18n | **next-intl** — Hebrew (default, RTL) + English (LTR) |
| Backend / DB | **Supabase** (PostgreSQL + Storage), region **Ireland `eu-west-1`** |
| Hosting | **Vercel** (auto-region edge), **Cloudflare** edge later for IL speed |
| Fonts | **Frank Ruhl Libre** (headings, HE+LAT serif) + **Heebo** (body/UI, HE+LAT sans) |
| Images | `StoreImage` primitive (wraps `next/image`) + Supabase Storage `media` bucket; Unsplash placeholders during testing |

Full rationale + portability rules: **ARCHITECTURE.md**.

---

## 3. Languages & RTL

- **Frontend:** Hebrew (primary) + English (secondary). **Admin (future): English only.**
- URL strategy: `localePrefix: 'as-needed'` → Hebrew at `/` (no prefix), English at `/en`.
- `<html lang dir>` switches per locale (`he`→`rtl`, `en`→`ltr`).
- UI strings live in `messages/he.json` + `messages/en.json`.
- DB content is bilingual via `jsonb {he,en}` columns (see ARCHITECTURE.md §DB).
- Use **logical CSS** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `text-start/end`) so one layout serves both directions.

---

## 4. Homepage Structure (12 sections — Phase 1 scope)

Order top→bottom (driven by the scope doc + reference screenshots):

1. **Header** — logo, main nav, search, language switcher, wishlist, cart, WhatsApp; **sticky**; mobile hamburger. Thin top utility bar (cart total / login / social).
2. **Hero** — large lifestyle image, optional slider, headline + supporting text, primary + secondary CTA. **Announcement marquee bar directly under the hero** (admin-controlled messages + speed).
3. **Customer Community / UGC** (NEW) — "see us from our customers' homes", rating stars, customer images/reviews preview; CTA → Community Gallery. *(Links to a UGC page we build later — do not build that page now.)* Positioned high for trust.
4. **Instagram Feed** — last 7–9 posts as circular items with a slider; CTA Follow Us.
5. **Product Categories** — circular cards (image + title). **Desktop:** subtle hover motion + show product count on hover. **Mobile:** product count shown under the name by default. Admin: add/reorder/hide + upload category image.
6. **Best Sellers** — product cards (image, name, price, rating, wishlist, sale badge, add-to-cart). Max 8. CTA View All.
7. **Shop by Look / Interactive Gallery** — large room image with **hotspots**; click → product preview (image, name, price, View Product). Multiple images via slider. Admin places hotspots + links products.
8. **Product Collection Showcase** — collection image + title (Bedroom / Living Room / Dining). CTA Explore Collection.
9. **Brand Story** — lifestyle image, short story, brand values, CTA Learn More. (Includes the "how to choose furniture" guide block.)
10. **Testimonials** — name, rating, review text; carousel; admin managed.
11. **Blog** — latest posts (image, date, title, excerpt), carousel.
12. **Footer** — company/customer-service links, social, language switcher, newsletter, copyright. Dark charcoal background.

**Everything on the homepage must be admin-manageable** (Phase 1 builds the data shapes + rendering; the admin UI itself is a later phase).

---

## 5. Design Language (from reference screenshots)

- **Palette:** sand/cream background `#F7F2EC`, white cards, charcoal ink `#1A1815` (footer/text),
  **terracotta/clay accent `#DD7B3B`** (CTAs, sale badges, logo), warm neutral borders `#E7DFD4`.
- **Logo:** armchair line-mark + `LIVANO` wordmark (wide tracking) / `HOME` small beneath.
- **Product card:** white, rounded, sale badge top-corner, wishlist heart, centered name, star rating,
  price (strikethrough when on sale), full-width rounded terracotta "add to cart" button.
- **Category card:** circular image with a floating white pill label.
- **Feel:** premium, minimal, lots of lifestyle imagery, generous spacing, soft rounded corners.

---

## 6. Project Structure

```
app/
  [locale]/ layout.tsx · page.tsx (home) · globals.css
  layout.tsx (root) · sitemap.ts · robots.ts
components/
  layout/  header, footer, announcement-bar, language-switcher, whatsapp-button, mobile-menu
  home/    hero, community-ugc, instagram-feed, category-grid, best-sellers,
           shop-by-look, collection-showcase, brand-story, testimonials, blog-preview
  catalog/ product-card, category-card
  ui/      button, badge, rating, container, section-heading
lib/
  supabase/ client.ts · server.ts · types.ts
  i18n/     routing.ts · navigation.ts · request.ts
  config/   site.ts (nav, social, brand, whatsapp)
  data/     seed.ts (in-repo sample content for testing/fallback)
  server/   home.ts (data access: getCategories/getBestSellers/getTestimonials/…)
  storage.ts (image URL seam) · utils.ts (cn, formatPrice)
messages/  he.json · en.json
supabase/  migrations/0001_init.sql · seed.sql
middleware.ts · next.config.mjs · tailwind.config.ts · .env.example
```

---

## 7. Data Layer (testing phase)

- All homepage data is fetched through **`lib/server/home.ts`** (the single data-access seam).
- It reads from **Supabase** when env vars are present; otherwise falls back to **`lib/data/seed.ts`**
  so the site **renders and deploys on Vercel even before Supabase keys are configured**.
- DB schema lives in **`supabase/migrations/`** (version-controlled) with sample rows in `seed.sql`.
- Business logic stays in `lib/server` (never in components) — portability rule.

---

## 8. NOT in Phase 1 (do not build yet)

Cart · checkout · orders · customer accounts · payments · WhatsApp messaging · AI · the full
product configurator · the UGC page · real Instagram API · full blog CMS · order-sync to the
dashboard · custom domain · production Supabase project. Build **data shapes + rendering**, not flows.

---

## 9. Conventions

- TypeScript everywhere; components are **reusable + mobile-first**; no duplicated markup.
- **Images: always use `StoreImage` (`components/ui/store-image.tsx`), never `next/image` directly.** It resolves
  the storage path (seam), renders an empty-safe placeholder (next/image throws on empty `src`), and optimizes
  (AVIF/WebP + responsive srcset). Pass `path` (a raw storage path OR absolute/blob URL), not `src`. The only file
  importing `next/image` is `StoreImage`. Exceptions (already empty-guarded, justified): the PDP gallery
  **lightbox** (on-demand full-res, interaction-gated, never LCP), review blob previews, configurator thumbs. The
  PDP gallery **main image + thumbnails use `StoreImage`** (migrated in Slice 5).
- Config-driven (nav, social, thresholds in `lib/config`), **no hardcoded business values** in components.
- Secrets only in `.env.local` (gitignored) + Vercel env. Names in `.env.example`.
- Env var names: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`.
- Reference material (old site backup `.tar.gz`, `.sql`, screenshots) is **gitignored**.

---

## 10. Change Log

| Date | Change |
|---|---|
| 2026-06-23 | Repo initialized + connected to GitHub (`ananmusa93/livanoHome-Website`) + Vercel. |
| 2026-06-23 | Added `CLAUDE.md` + `ARCHITECTURE.md`. Phase 1 scope captured from `pahse1.md` (Word doc) + 10 reference screenshots. |
| 2026-06-23 | Scaffolded Next.js 14 + TS + Tailwind + next-intl (HE/EN, RTL) + Supabase data layer; built the 12-section bilingual homepage with seed-data fallback. |
| 2026-06-24 | Supabase region moved to Ireland `eu-west-1` (new project). Fixed Vercel deploy via `vercel.json` (`framework: nextjs`). |
| 2026-06-24 | **Phase 2 — Category listing** (`/shop`, `/shop/[category]`): hero+breadcrumb, toolbar (count/search/sort/grid-list), filter sidebar (desktop) + drawer (mobile), Quick View modal, pagination, loading skeleton. `lib/server/catalog.ts`. |
| 2026-06-24 | **Phase 2 — Product detail page + Configurator Engine** (`/product/[slug]`). Data-driven option-group engine (`lib/configurator/{types,engine}.ts`) — bed/sofa/chair/table from one engine; renders only groups assigned to the product (CMS-ready). Catalog-based fabric system (master library + per-product catalog/color availability, out-of-stock). Gallery+zoom, live price/summary/validation, mattress auto size-match, sofa modular pieces w/ custom-dim validation + L/U orientation, tabs (desktop)/accordion (mobile) + dimension zoom, FAQ, related, mobile sticky bar, Product JSON-LD. Seed in `lib/data/{fabric-catalogs,products-detail-seed}.ts`, seam `lib/server/product.ts`. |
| 2026-06-25 | **Admin Phase 0 — foundation** (Approach A: gated `/admin` route group inside this repo, writing to this storefront's OWN Supabase project — fully independent from the Livano Dashboard). Dedicated `/admin/login`, gated `(protected)` layout + overview, separate **English/LTR** root layout (`app/admin/layout.tsx`, per §3 admin-English-only). Supabase SSR auth (`getSupabaseServer`/`getSupabaseServerAction`), server-only service-role client (`lib/supabase/admin.ts`, `import 'server-only'`), middleware session refresh on `/admin`. **Capability-based RBAC** (`lib/config/permissions.ts`): roles = free TEXT, gating via `hasCapability()` not role strings; Owner + Admin now, scoped roles need no migration. Migration `0002_admin_rbac.sql` (profiles + auto-create trigger + RLS + Owner promotion). Auth-gated routes `force-dynamic`. Runbook: `ADMIN-SETUP.md`. Next: Phase 1 = Orders, then Customers. |
| 2026-06-26 | **CMS Slice 1 — database foundation (migrations authored, pending apply).** Three additive, idempotent migrations for a dashboard-managed CMS with Yoast-style integrated SEO. `0003_cms_seo_pages.sql`: `seo` jsonb + real `noindex` bool on products/categories/collections/blog_posts (hybrid SEO model — slug stays a column, rest in one jsonb bag); `categories.parent_id` (tree); `blog_posts.category`+`read_minutes` (+guarded backfill of the 3 seeded posts); `pages` table (static/home/landing, single-home partial-unique index, status/kind/slug CHECKs, `is_system`, authorship); `redirects`; `created_by`/`updated_by` on the 4 catalog tables; `settings` timestamps + `seo_defaults`/`brand`/`commerce` seeds (brand moved out of `lib/config/site.ts`). `0004_home_cms.sql`: `is_featured`(+`featured_position`)/`is_visible` curation flags on products/collections/categories (first-apply best-seller→featured backfill), `promo_banners`, created/updated_at + scheduling on the home-section tables, and the singleton **Home page row** (`kind='home'`) whose `content.sections` is the reorder/toggle registry (section order was hardcoded JSX). `0005_configurator.sql`: configurator + rich-PDP schema (`option_groups`/`options` + reusable join, fabric master library `fabric_catalogs`/`fabric_colors` + `product_fabric_availability` with price override, `product_tabs`/`product_reviews`/`product_faq`/`product_related`, PDP head cols `sku`/`subtitle`/`highlights`/production days/`detail_status`) — created **inert** (PDP still reads seed). Same RLS model as 0001 (public read `using(true)`, writes service-role only). **Static-page bodies + home headings/brand-story are deliberately deferred to the CMS-wiring slice** (migrated programmatically from `lib/data/pages.ts` and verified against the renderer). PDP gallery reuses `product_images` (no second image table). `0006_media_library.sql`: **Media Library foundation** — `media_assets` (central registry keyed by unique `(provider, bucket, storage_path)`; bilingual alt/title/caption jsonb, kind/mime/size/dimensions, checksum dedupe, focal point, tags, soft-delete, authorship, metadata escape-hatch), `media_folders` (self-FK tree, sibling-unique slug via two partial indexes), `media_renditions` (thumb/responsive/format variants, 1→many, unique per `(asset,variant)`), `media_usages` (polymorphic "where used" soft-index — `entity_table`+`entity_id` with NO FK + advisory `position` — for safe delete). **Loosely coupled by design**: existing image TEXT columns are untouched (no FKs added) — registry links by VALUE (the path `lib/storage.ts::imageUrl()` already resolves), so optional FK tightening (e.g. `products.image_asset_id`) stays a future ADDITIVE change. A guarded backfill (§8/§8b) registers every real bucket path from all 12 image-bearing columns **and** `seo->>'ogImage'`, and populates `media_usages` — `LEADING`-slash-stripped to match `imageUrl()` exactly, skipping http/blob/data URLs (≈0 rows against the all-Unsplash seed). Created inert. **Adversarially verified** (3 read-only skeptics vs the real schema): idempotent, zero name collisions, every referenced column/uuid-PK/ON-CONFLICT-index confirmed; fixes applied — `trim(both)`→`trim(leading)` path normalization, added `media_usages.position`, documented the public-read RLS assumption. Run order: 0001→0002→0003→0004→0005→**0006**→seed. Next (separate confirmation each): Slice 2 types+seams, Slice 3 blog→DB, Slice 4 static pages→DB, Slice 5 PDP+sitemap, Slice 6 admin CMS editors. |
| 2026-06-26 | **CMS Slice 2 — image-delivery architecture (next/image-at-delivery, per owner's `phase1.md`).** Confirmed model: one stored original in the `media` bucket, all variants generated **on the fly** by the Next optimizer (no physical renditions; `media_renditions` stays schema-ready/empty for a future Sharp pipeline). Hardened `next.config.mjs` `images`: `formats:[avif,webp]`, `minimumCacheTTL` 31d (transforms are metered on Vercel), trimmed `deviceSizes`/`imageSizes`. **Introduced one image primitive — `components/ui/store-image.tsx` (`StoreImage`)** — and migrated **all 18 `next/image` sites** (17 files) to it via a 18-agent parallel workflow: it routes `path` through the storage seam, renders an **empty-safe placeholder** (next/image throws on empty `src` — a real crash risk on the 13 nullable-source sites), and delegates to next/image. Also fixed a **latent seam-bypass** in `hero`/`shop-by-look-interactive` (rendered bare `src` without `imageUrl()` → would break on DB storage paths). `next/image` now imported in **exactly one file** (the primitive); `imageUrl` kept where still needed (e.g. `blog/[slug]` OG metadata); removed a dead `next/image` import in `wishlist/page`. Deliberately **left** the PDP gallery (rapid-swap/lightbox), review **blob** previews, and already-lazy configurator thumbs as raw `<img>` (all empty-guarded) — scoped Slice-5 follow-ups, not debt. **Verified:** `tsc` 0 errors, `next build` passes, static audit (1 next/image import, 19 `<StoreImage>` usages across 17 files), adversarial diff review (props/priority/sizes/RTL preserved), and a live home-page render (all StoreImage sites paint with alt text, no console/server errors). Docs synced (`ARCHITECTURE.md §5`, §9 Conventions). |
| 2026-06-26 | **CMS Slice 3 — blog → DB** (owner-approved in `Reference Doc/phase1.md`). Rewired the blog data seam (`lib/server/pages.ts`) to read **blog POSTS** from the `blog_posts` table with a seed fallback, mirroring `lib/server/home.ts`: a local `fromSupabase<T>` (reads when `getSupabaseServer()` is configured; on no-env or query error → in-repo seed; when configured, **trusts the DB even when empty** — empty table → empty blog, missing slug → `null`→`notFound`, never stale seed) + `mapBlogCard` (row→card: `cover_path`→`cover`, `published_at`→`date`) + `mapBlogDetail` (card + `category`/`read_minutes`→`readMinutes`/`body`, with **defensive defaults** `{he:'',en:''}`/`0`/`[]` so a partially-seeded row renders an empty article rather than crashing). `getBlogList` (published, newest-first), `getBlogPost` (published `maybeSingle` by slug), `getRelatedPosts` (published, exclude slug, limit) are now DB-backed; static page CHROME (about/faq/contact/legal + `getBlogMeta` blog-index hero/categories/newsletter) stays seed → **Slice 4**. Completed the blog seed in `supabase/seed.sql`: the INSERT seeds card fields, then a **guarded backfill** (`where … and body is null`, idempotent, safe to re-run) fills `body` (jsonb array of `{he,en}` paragraphs), `category` (jsonb `{he,en}`), `read_minutes` for all 3 posts — sourced verbatim from `lib/data/pages.ts` `blogArticles` (using the rendered-truth plural `מדריכי קנייה` for `small-bedroom-ideas`), so the DB serves full articles (0003's own backfill no-ops, running before the seed inserts rows). DB path produces the **identical `BlogPostDetail` shape** the page already renders. **Verified:** `tsc` 0 errors, `next build` passes, live render of `/blog` (featured + 2 secondary + categories) and `/blog/style-tv-unit` (title, `date · category · read-minutes` meta, both body paragraphs, related posts) via the seed-fallback path — no regression, no console/server errors. Docs synced (`ARCHITECTURE.md §5`). Next (separate confirmation each): Slice 4 static pages→DB, Slice 5 PDP+sitemap+gallery, Slice 6 admin CMS editors/media picker. |
| 2026-06-26 | **CMS Slice 1 — architecture review of `Reference Doc/phase1.md` (Media Storage Architecture) + confirmed clean-slate improvements folded in.** Reviewed the owner's media-architecture doc against the as-built `0001`–`0006` schema via 3 independent lenses (requirement-mapping, redesign-risk skeptic, Shopify/WordPress best-practice): verdict = **the design is sound and already supported with NO forced redesign** (every gap is purely additive). Confirmed the modeling choices are the professional ones: image **type** (main/gallery/banner/thumbnail/OG) is a **usage role** in `media_usages.field` (one physical file can play different roles), not a flat column; "is primary" is a relationship (`products.image_path` + `product_images.position`); OG image lives in `seo` jsonb (0003) and is tracked in `media_usages`; reuse via `media_assets.checksum`; safe-delete/orphan via `media_usages`; responsive/WebP via `media_renditions`. **Folded in now (clean slate = free; later = a data migration)**, all per owner decision: (1) **renamed the single bucket `product-images` → `media`** across `0001` (bucket create), `0006` (×2 column defaults + both backfill literals) and `lib/storage.ts` (`BUCKET`); (2) added **`product_images.caption` jsonb** (bilingual gallery caption, `0001`); (3) added optional **`banner_path text`** (wide hero banner, distinct from cover/thumbnail) on **categories/collections/blog_posts** (ALTERs in `0003`) and **pages** (in its CREATE TABLE) — wired into the `0006` backfill (`field='banner_path'`). **Deferred** `product_images.is_primary` (the pointer+position convention already covers it; additive later with zero risk). Docs synced (`ADMIN-SETUP.md`, `ARCHITECTURE.md §5`). No app/seed code depends on `product_images`/the bucket string yet (storefront still reads the in-repo seed), so these are zero-regression. Still pending the owner's go-ahead to **run** the migrations. |
| 2026-06-26 | **CMS Slice 4 — static pages → DB** (owner-approved continuation). Rewired the static-page getters in `lib/server/pages.ts` to read the `pages` table (migration 0003) via a new `getPageRow(slug)` (published `maybeSingle`) + `pageSeo`/`pageHero` reconstruct helpers: `getAboutPage`/`getFaqPage`/`getContactPage`/`getLegalPage`/`getBlogMeta` now DB-backed. **Deliberate two-rule fallback** (documented in the seam): blog *posts* (collection) trust-DB-to-empty; static *pages* are required **SYSTEM SINGLETONS** (routes always exist, getters non-null) so they fall back to `lib/data/pages.ts` when Supabase is absent **or** the row is missing/errored → the page always renders. Storage map: `title`←hero.title, `excerpt`←hero.intro, `banner_path`←hero.image, `seo`←{metaTitle,metaDescription,ogImage}, page-type-specific rest→`content` (jsonb). **Zero-drift seed**: new committed generator `scripts/gen-pages-seed.mjs` compiles `lib/data/pages.ts` (its only import is a type → erased) and emits a delimited, idempotent (`ON CONFLICT (slug) DO NOTHING`) 9-row `pages` block into `supabase/seed.sql` (about/faq/contact/blog + 5 legal), so the DB seed matches the seam fallback **byte-for-byte** and SQL-escapes correctly — re-run after editing `pages.ts`. **Verified:** a throwaway **round-trip check proved all 9 pages lossless** (pages.ts → generator row → jsonb → seam reconstruct → renderer shape, value-equal); `tsc` 0 errors; `next build` prerenders all 9 static pages as **SSG in both locales**; live render of all 18 routes (9 × he/en) — correct localized content + `lang`/`dir`, banner image paints, **the legal-only `updated` field confirmed present on `/terms`+`/privacy` and absent elsewhere** (proves page-type `content` reconstruction), no console/server errors. (Two transient artifacts diagnosed, not bugs: a stale `.next` cache after running `build` against the live dev server → restart; and the `NEXT_LOCALE` cookie flipping prefix-less routes he↔en in the preview client.) Docs synced (`ARCHITECTURE.md §2` seam status → static pages now DB-backed + the seed-sync note). Next (separate confirmation each): Slice 5 PDP+sitemap+gallery, Slice 6 admin CMS editors/media picker. |
| 2026-06-26 | **CMS Slice 5 — PDP → DB + full sitemap + gallery optimization** (owner-approved continuation). (1) **PDP DB-backed:** `lib/server/product.ts` `getProductDetail`/`getDetailSlugs` now read the `products` table (published, by slug `maybeSingle`) with a seed fallback, mirroring `getBlogPost`'s COLLECTION rule — when Supabase is configured the DB is **authoritative for existence** (published row → hydrate; missing slug → `null`→`notFound`, never a phantom seed product; the shop listing is already DB-authoritative so only DB products are ever linked); not-configured / query-error → in-repo seed so every link still renders. **Hydration model:** a DB product is built from the default-template baseline (`buildDetailFromCatalog` → consistent price math + default configurator `groups`), then real DB data is overlaid where present — head columns (`sku`/`subtitle`/`description`/`delivery_days`/`production_days_*`/`highlights`), gallery from `product_images` (ordered), tabs from `product_tabs` (visible, ordered → `mapTab`), reviews from `product_reviews` (visible, newest → `mapReview`), each parallel-fetched and degrading to the baseline on its own error. **Per-product configurator OPTION data is left to the admin editor (Slice 6)** — the loader deliberately does NOT fabricate a generic→specialized option mapping, so a DB product uses the default-template groups until options are authored. (2) **Full bilingual sitemap:** `app/sitemap.ts` is now async + DB-backed via the existing seams — emits every indexable route in **both locales** (he at `/`, en at `/en`) with reciprocal `alternates.languages` hreflang: home, shop, all categories (`getAllCategories`), all products (`getDetailSlugs`), blog + posts (`getBlogList`), about/faq/contact + 5 legal (`legalSlugs`). Excludes non-indexable utility routes (cart/checkout/wishlist/order-confirmation) and any page flagged `noindex` in the `pages` table via a new `getNoindexSlugs()` seam (returns `[]` when unconfigured → nothing hidden in seed mode). (3) **Gallery optimization:** `components/product/product-gallery.tsx` main image + thumbnails migrated from raw `<img>` to `StoreImage` (next/image) — main = `fill` + `priority` on the first frame + `sizes="(min-width:1024px) 50vw, 100vw"` on a responsive-aspect container; thumbs = `fill`, lazy, `10vw/20vw`. **The full-res lightbox stays a raw `<img>`** (on-demand, interaction-gated, `object-contain`, never the LCP — a justified, documented exception). **Verified:** `tsc` 0 errors; `next build` passes (sitemap prerenders static, PDP server-renders on demand, both locales); live PDP render (h1 "Sefron Upholstered Bed") with the **main image confirmed as next/image** `fill`+`fetchPriority="high"`+`srcSet` 384w→2560w+`sizes` (LCP `<link rel=preload as=image>` emitted), thumbs at `10vw/20vw`; **`/sitemap.xml` = 64 `<url>` entries (32 routes × 2 locales), every entry with reciprocal he+en hreflang**, utility routes excluded; no console/server errors. (Transient `.next` corruption from running `build` against the live dev server → clean `.next` + restart, as in Slice 4.) Docs synced (`ARCHITECTURE.md §2 seam status, §5 image exceptions, §6 sitemap`). Next (separate confirmation): Slice 6 admin CMS editors / media picker + per-product configurator option authoring. |
