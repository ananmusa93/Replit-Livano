# LivanoHome Storefront — Architecture (Technical)

Technical reference for engineers. Pairs with **CLAUDE.md** (project memory). Read both before changing
schema, the data layer, i18n, or SEO.

---

## 1. Goals & Principles

The platform is designed for **long-term, scalable furniture e-commerce** — built for future growth, not
just today's requirements. Architecture must be: **scalable, modular, maintainable, secure, SEO-friendly,
high-performance, cloud-ready, multi-language, and easy to extend.**

**Portability rules (non-negotiable — guard against vendor lock-in):**
1. App is a **container-ready** Next.js build (`output: 'standalone'`) → runs on Vercel today, any
   container host (AWS/GCP/Azure/DO/VPS) tomorrow.
2. Database is **standard PostgreSQL** (no proprietary DB). Schema in version-controlled migrations.
3. Files in **S3-compatible** object storage (Supabase Storage; swappable via the storage seam).
4. **Business logic lives in our own code** (`lib/server/*`), never in vendor-proprietary functions.
5. **Config in environment variables**; integrations behind adapter seams.
6. Data is fully **exportable** (logical `pg_dump`) — products, categories, content, settings, etc.

Net effect: any future move (provider→provider, EU→Israel, multi→single) is a **routine migration, not a rebuild.**

---

## 2. Runtime Architecture

```
Browser (HE/EN, RTL)
   │
   ▼
Next.js App Router (Vercel, region iad1/auto)   ── Server Components fetch data server-side
   │   - [locale] routing (next-intl)
   │   - Server Components + selective Client Components
   │   - Metadata API · sitemap · robots · JSON-LD
   ▼
lib/server/* (data-access seam)  ──►  Supabase (PostgreSQL + Storage, Ireland eu-west-1)
   │                                   - RLS public-read on published content
   └─ falls back to lib/data/seed.ts when Supabase env is absent (testing)
```

- **Rendering:** Server Components by default (fast, SEO-friendly). Client Components only where
  interactivity is required (sliders, hover, language switch, mobile menu). Use ISR/static where possible.
- **Data fetching** is centralized in `lib/server/*` so caching, source, and shape are controlled in one place.
- **Seam status (DB-backed vs seed).** Each seam follows the same `fromSupabase` pattern (read when
  `getSupabaseServer()` is configured; else seed; on error → seed; when configured, trust the DB even when empty).
  - **DB-backed:** home sections (`home.ts`), catalog/category (`catalog.ts`), **blog posts** (`pages.ts` —
    list/detail/related, *Slice 3*), **static pages + the blog-index chrome** (`pages.ts` — about/faq/contact/legal
    via the `pages` table, plus `getBlogMeta`: hero/categories/newsletter, *Slice 4*), **the PDP**
    (`product.ts` — `getProductDetail`/`getDetailSlugs` from `products` + `product_images`/`product_tabs`/
    `product_reviews`, *Slice 5*).
  - **Two fallback rules (on purpose):** blog *posts* are a COLLECTION → trust the DB even when empty (empty table →
    empty blog; missing slug → `notFound`, never stale seed). Static *pages* are required SYSTEM SINGLETONS whose
    routes always exist and whose getters are non-null → they fall back to `lib/data/pages.ts` when Supabase is
    absent **or** the row is missing/errored, so the page always renders. The `pages`-row storage map is:
    `title`←hero.title, `excerpt`←hero.intro, `banner_path`←hero.image, `seo`←{metaTitle,metaDescription,ogImage},
    page-type-specific rest→`content` (jsonb); `lib/server/pages.ts` reconstructs each renderer shape from the row.
  - **Seed sync:** `scripts/gen-pages-seed.mjs` compiles `lib/data/pages.ts` and emits the `pages` seed block into
    `supabase/seed.sql` (delimited, idempotent `ON CONFLICT (slug) DO NOTHING`) so the DB seed always matches the
    seam fallback byte-for-byte. Re-run it after editing `lib/data/pages.ts`.
    The PDP overlays real DB content (head columns, gallery, tabs, reviews) onto a default-template baseline
    (`buildDetailFromCatalog` → consistent price math + the default configurator groups); per-product configurator
    OPTION data is authored in the admin editor (Slice 6), so the loader never fabricates a generic→specialized
    option mapping. Like the blog, the PDP is a COLLECTION: when configured, the DB is authoritative for existence
    (published row → hydrate; missing slug → `notFound`, never a phantom seed product).
  - **Seed-only (pending later slices):** none — all read seams are DB-backed; per-product configurator options
    + the admin write/editor surface land in Slice 6.

---

## 3. Internationalization (i18n) & RTL

- **Library:** `next-intl` v3 (App Router).
  - `lib/i18n/routing.ts` — `locales: ['he','en']`, `defaultLocale: 'he'`, `localePrefix: 'as-needed'`.
  - `lib/i18n/navigation.ts` — locale-aware `Link`, `redirect`, `usePathname`, `useRouter`.
  - `lib/i18n/request.ts` — `getRequestConfig` loads `messages/{locale}.json`.
  - `middleware.ts` — `createMiddleware(routing)` for locale negotiation.
- **Direction:** `app/[locale]/layout.tsx` sets `<html lang dir>` (`he`→`rtl`, `en`→`ltr`).
- **UI strings:** `messages/he.json` + `messages/en.json` (typed keys).
- **DB content:** bilingual `jsonb {he,en}` columns; render with the active locale, fall back to `he`.
- **SEO:** `hreflang` alternates (he ↔ en) + `x-default → he`; per-locale slugs.

---

## 4. Database Schema (PostgreSQL / Supabase)

Designed normalized, indexed, multi-language, configurator-ready. Phase 1 creates the foundation that
later phases extend. **i18n fields are `jsonb {he,en}`.** All tables get `id uuid pk`, `created_at`, `updated_at`.

| Table | Purpose (Phase 1 use) |
|---|---|
| `categories` | name(jsonb), slug, image_path, parent_id, position, is_visible, type (room\|item\|brand) |
| `products` | name(jsonb), slug, description(jsonb), base_price, currency, rating, review_count, is_best_seller, status, delivery_days |
| `product_images` | product_id, storage_path, alt(jsonb), position |
| `product_categories` | product_id × category_id (m2m) |
| `product_options` *(future-ready)* | option groups (size/color/fabric/material) — schema stubbed for the configurator |
| `option_values` *(future-ready)* | values + price_delta + swatch (hex/image) |
| `collections` | name(jsonb), slug, image_path, position (Bedroom/Living/Dining showcase) |
| `testimonials` | author, rating, body(jsonb), position, is_visible |
| `blog_posts` | title(jsonb), slug, excerpt(jsonb), cover_path, published_at, status |
| `homepage_sections` | key, is_enabled, position, settings(jsonb) — drives section order/visibility from admin |
| `hero_slides` / `announcements` | hero media + the under-hero marquee messages (+ speed) |
| `shop_by_look` / `look_hotspots` | room images + hotspots (x%, y%, product_id) |
| `ugc_posts` *(stub)* | customer images + ratings (page built later) |
| `settings` | singleton key/value (free-ship threshold, currency, socials) |

**Indexing:** btree on slugs/status/position; GIN on jsonb where filtered; FK indexes on m2m. **RLS:** public
**read** on `status='published'/is_visible`; writes via server (service role) / admin only.

> Phase 1 may seed a subset; tables marked *future-ready/stub* are created (or documented) so later phases
> extend by **configuration, not rebuild**.

---

## 5. Image & Media Strategy

- Originals in a single **Supabase Storage `media` bucket** — one bucket for **all** website images (products, categories, collections, home, blog, pages, OG). Public read in Phase 1; **private + signed URLs** come with the admin phase. The registry (`0006`) is bucket-agnostic, so a second bucket (private docs/video) or a CDN/non-Supabase provider needs no redesign.
- Delivery via **`next/image`** (AVIF/WebP, responsive `sizes`, lazy-load). CDN-friendly; Cloudflare in front later.
  - Single stored **original**; all variants (format + responsive widths) are generated **on the fly at delivery**
    by the Next image optimizer and CDN-cached — **no physical renditions in Storage**. The `media_renditions`
    table stays schema-ready (empty) so a future Sharp pipeline can be added **without** a DB or call-site redesign.
  - `next.config.mjs` `images` is tuned for this: `formats: [avif, webp]`, `minimumCacheTTL` 31 days (transforms are
    metered on Vercel), and trimmed `deviceSizes`/`imageSizes` ladders (fewer billed transforms). See its comments.
- **All content images render through one primitive — `components/ui/store-image.tsx` (`StoreImage`)** — never
  `next/image` directly. It (1) routes `path` through the storage seam, (2) renders an **empty-safe placeholder**
  instead of crashing on a null/empty source (`next/image` throws on empty `src` — real risk with nullable DB
  columns), and (3) delegates to `next/image` for optimization. Future blur placeholders / Sharp renditions plug in
  here once. **The only file importing `next/image` is `StoreImage` itself.**
- All image access goes through **`lib/storage.ts`** (the storage seam) so the provider is swappable.
- **Deliberate raw `<img>` exceptions** (not via `StoreImage`, all already empty-guarded): the PDP gallery
  **lightbox** (on-demand full-res, interaction-gated, `object-contain`, never the LCP), review media **blob**
  previews, and small already-lazy configurator thumbs (add-ons, mattress). The PDP gallery **main image +
  thumbnails were migrated to `StoreImage`** in *Slice 5* (main = `fill` + `priority` on the first frame +
  `sizes="(min-width:1024px) 50vw, 100vw"`; thumbs = `fill`, lazy, `10vw/20vw`) — only the lightbox stays raw.
  None are technical debt — each is a scoped, justified exception.
- During testing, seed data may use **Unsplash** URLs (configured in `next.config` `images.remotePatterns`).

### Media Library ↔ StoreImage contract (LOCKED 2026-06-26)

The owner-confirmed integration model (do not deviate without an explicit decision):

1. **Path-by-value for Phase 1.** The CMS stores **only the `storage_path` string** of the selected asset in the
   entity's existing image column (e.g. `products.image`, `blog_posts.cover`, `pages.banner_path`, `seo.ogImage`).
   `media_assets.storage_path` is deliberately the *same* identifier `imageUrl()` resolves — so `StoreImage`
   renders it with **no extra component work**. `*_asset_id` FK references are a possible future phase **only** if a
   clear benefit appears; they would change the data layer (resolve id→path), **never** `StoreImage`.
2. **`StoreImage` stays a pure presentation component** — it never queries the DB. Any asset metadata it needs
   (notably **localized `alt`**) is resolved in the **data layer (`lib/server/*`)** and passed in as props. The
   component contract is: *give it a `path` (+ `alt`), it resolves and renders.*
3. **Media Library architecture stands:** one public `media` bucket, one stored original per asset, optimization at
   delivery via `next/image`, the Library owns select/manage, and the DB holds **only references + metadata**.
4. **Slice 6 (admin) wires the loop for every editor** — Products, Categories, Collections, Blog Posts, Static
   Pages, Home, and SEO images. Selecting an asset must (a) save its `storage_path` into the field and
   (b) upsert the `media_usages` row (keep "where used" / safe-delete accurate). The render side (this contract)
   is already done; Slice 6 adds only the picker + save path.
5. **Signed-URL evolution** (private bucket, later): resolve signed URLs **upstream in the RSC data layer** and pass
   the result as `path` (the seam passes `http(s)` through). The seam absorbs it; `StoreImage` does not change.

---

## 6. SEO Architecture

- **Metadata API** per route/locale (title, description, canonical, OG/Twitter).
- **hreflang** alternates + `x-default`.
- **Structured data (JSON-LD):** `Organization` + `WebSite` (home), `Product` + `AggregateRating` (PDP),
  `BreadcrumbList`, `Article` (blog), `ItemList` (category) — added per page type.
- **`app/sitemap.ts`** — full bilingual sitemap (*Slice 5*): every indexable route in **both locales** (he at `/`,
  en at `/en`) with reciprocal `alternates.languages` hreflang. Routes come through the same DB-backed seams the
  pages use (`getDetailSlugs` products, `getAllCategories` categories, `getBlogList` posts, `legalSlugs` + static
  pages) → it lists DB content when configured, seed otherwise. Excludes non-indexable utility routes
  (cart/checkout/wishlist/order-confirmation) and any page flagged `noindex` in the `pages` table
  (`getNoindexSlugs`). Paired with **`app/robots.ts`**. Clean, slug-based URLs.
- SEO is part of the architecture, not an afterthought (per scope).

---

## 7. Frontend Architecture

- **Component-based + reusable + mobile-first.** Shared primitives in `components/ui`; sections in
  `components/home`; catalog atoms in `components/catalog`.
- Server Components for content; Client Components only for interactivity (sliders, hover, menu, lang switch).
- No duplicated markup; layout via Tailwind tokens (colors/fonts/spacing) defined once in `tailwind.config.ts`.

---

## 8. Backend Architecture

- **API-driven / service-oriented / extensible.** Data access + business logic in `lib/server/*`
  (service modules), separated from presentation. Config-driven (`lib/config/*`), minimal hardcoding.
- Future write paths (admin, orders) will be **Route Handlers / Server Actions** using the service-role
  client, mirroring the read seam — so adding write features doesn't touch components.

---

## 9. Environments & Deployment

| Env | Code | Data |
|---|---|---|
| Local | `.env.local` | testing Supabase project (or seed fallback) |
| Preview (Vercel) | per-branch / PR | testing Supabase project |
| Production (later) | `main` | dedicated prod Supabase project |

- **GitHub:** `ananmusa93/livanoHome-Website`, branch `main`, feature branches → PR → Vercel preview.
- **Vercel:** Next.js preset, function region `fra1`, env vars set in project settings.
- **Build portability:** `next.config.mjs` sets `output: 'standalone'` so a Dockerfile can be added with no rework.

**Env vars:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
`NEXT_PUBLIC_SITE_URL`. (`.env.example` documents names; values never committed.)

---

## 10. Roadmap (post Phase 1)

1. **Admin panel** (English) — manage products, categories, configurator options, fabric catalogs,
   homepage content, testimonials, blog, SEO, translations.
2. **Catalog pages** — listing (filter/search), product detail + **configurator** (size/color/fabric/material).
3. **Cart + checkout** (phone-first, email optional) + **payments** (PayPlus/Meshulam — cards/Bit/installments).
4. **Order capture + sync** to the external operations platform (API).
5. **UGC page, Instagram API, blog CMS, reviews**, WhatsApp, AI assistant.

Each is additive — config/extension over rewrite, per the principles in §1.
