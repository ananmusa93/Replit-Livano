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
| Images | `next/image` + Supabase Storage (signed URLs); Unsplash placeholders during testing |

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
