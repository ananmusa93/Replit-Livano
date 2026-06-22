# LivanoHome — Storefront (Testing)

Custom-coded bilingual (English / Hebrew, RTL) furniture storefront for **LivanoHome**.
This is the **testing project** to validate the architecture before production.

> ⚠️ Independent project — **not** connected to the Livano Dashboard repository or its database.

## Stack
- **Next.js** (App Router) + **TypeScript**
- **Tailwind CSS**
- **Supabase** (PostgreSQL + Storage) — Frankfurt (`eu-central-1`)
- **Vercel** (hosting) — function region Frankfurt (`fra1`)

## Status
Project setup phase. Application scaffolding has not been added yet.

## Testing objectives
- [ ] Deploy successfully on Vercel
- [ ] Connect to Supabase
- [ ] English / Hebrew support + full RTL
- [ ] Product structure
- [ ] Image management (Supabase Storage, signed URLs)
- [ ] SEO structure (metadata, hreflang, sitemap, robots, JSON-LD)
- [ ] Performance (Core Web Vitals)

## Environment variables
See `.env.example`. Secrets live in `.env.local` (gitignored) and in Vercel project settings.

## Notes
The previous WordPress/WooCommerce site backup and database dump are kept in this folder
locally for reference but are **excluded from git** (see `.gitignore`).
