import type { ProductDetail } from '@/lib/configurator/types';
import type { Product } from '@/lib/supabase/types';
import { getSeedProductDetail, productDetails } from '@/lib/data/products-detail-seed';
import { buildProductCatalogs } from '@/lib/data/fabric-catalogs';
import * as seed from '@/lib/data/seed';

/**
 * Product-detail data seam. Returns a fully-configured ProductDetail.
 *
 * Phase 1: rich seed for the showcase products; for any other catalog product a
 * minimal detail is synthesized so every product link works. When the admin/CMS
 * lands, this reads the persisted option groups from Supabase instead.
 */

/** Synthesize a minimal configurable detail for a plain catalog product. */
function synthesizeDetail(p: Product): ProductDetail {
  return {
    id: p.id,
    slug: p.slug,
    type: 'other',
    sku: `LV-${p.id.toUpperCase()}`,
    name: p.name,
    description: {
      he: 'מוצר מותאם אישית בעבודת יד. בחרו בד וצבע והוסיפו הערות לפי הצורך.',
      en: 'A handcrafted, customizable piece. Choose your fabric and color, and add notes as needed.',
    },
    basePrice: p.basePrice,
    discountPct: p.discountPct ?? null,
    rating: p.rating,
    reviewCount: p.reviewCount,
    gallery: [p.image],
    deliveryDays: 28,
    groups: [
      {
        id: 'fabric',
        kind: 'fabric',
        title: { he: 'בד וצבע', en: 'Fabric & color' },
        required: true,
        catalogs: buildProductCatalogs(['velvet', 'linen', 'boucle']),
      },
      {
        id: 'notes',
        kind: 'notes',
        title: { he: 'הערות מיוחדות', en: 'Special notes' },
      },
    ],
    tabs: [
      { id: 'delivery', kind: 'rich', title: { he: 'משלוח והרכבה', en: 'Delivery & installation' }, content: { he: 'משלוח והרכבה חינם בכל הארץ.', en: 'Free nationwide delivery and assembly.' } },
    ],
    faq: [],
  };
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  // Rich seed first.
  const rich = getSeedProductDetail(slug);
  if (rich) return rich;

  // Otherwise synthesize from the catalog product, if it exists.
  const base = seed.bestSellers.find((p) => p.slug === slug);
  if (base) return synthesizeDetail(base);

  return null;
}

export async function getRelatedProducts(slug: string, limit = 4): Promise<Product[]> {
  return seed.bestSellers.filter((p) => p.slug !== slug).slice(0, limit);
}

/** Slugs to statically pre-render. */
export function getDetailSlugs(): string[] {
  return Object.keys(productDetails);
}
