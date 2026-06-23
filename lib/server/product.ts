import * as seed from '@/lib/data/seed';
import {
  buildDetailFromCatalog,
  getSeedProductDetail,
  productDetails,
} from '@/lib/data/products-detail-seed';
import type { ProductDetail } from '@/lib/configurator/types';

/**
 * Resolve a product's full detail (configurator included).
 *
 * Phase 1: seed-driven. An explicitly seeded product wins; otherwise we build a
 * working detail from the catalog product (default bed configurator) so every
 * /product/[slug] link renders. Supabase-backed lookup arrives with the admin phase.
 */
export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  // 1. Explicit seed
  const explicit = getSeedProductDetail(slug);
  if (explicit) return explicit;

  // 2. Build from a catalog product
  const catalogProduct = seed.bestSellers.find((p) => p.slug === slug);
  if (catalogProduct) return buildDetailFromCatalog(catalogProduct);

  return null;
}

/** Known detail slugs (explicit seeds + catalog products) — for static params. */
export async function getDetailSlugs(): Promise<string[]> {
  const explicit = Object.keys(productDetails);
  const catalog = seed.bestSellers.map((p) => p.slug);
  return Array.from(new Set([...explicit, ...catalog]));
}
