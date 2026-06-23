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

- Originals in **Supabase Storage** (`product-images` bucket, **private + signed URLs**).
- Delivery via **`next/image`** (AVIF/WebP, responsive `sizes`, lazy-load). CDN-friendly; Cloudflare in front later.
- All image access goes through **`lib/storage.ts`** (the storage seam) so the provider is swappable.
- During testing, seed data may use **Unsplash** URLs (configured in `next.config` `images.remotePatterns`).

---

## 6. SEO Architecture

- **Metadata API** per route/locale (title, description, canonical, OG/Twitter).
- **hreflang** alternates + `x-default`.
- **Structured data (JSON-LD):** `Organization` + `WebSite` (home), `Product` + `AggregateRating` (PDP, later),
  `BreadcrumbList`, `Article` (blog), `ItemList` (category) — added per page type.
- **`app/sitemap.ts`** (per-locale URLs) + **`app/robots.ts`**. Clean, slug-based URLs.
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
