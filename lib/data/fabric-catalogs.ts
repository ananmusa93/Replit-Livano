import type { FabricCatalog } from '@/lib/configurator/types';

/**
 * Master fabric library (global). Products reference a subset of these catalogs
 * and may mark individual colors out_of_stock. In Phase 1 this is seed data;
 * the admin/CMS phase will persist + manage it. (scope §"FABRIC CONFIGURATION")
 */

const tex = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=600&q=80`;
const full = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

export const fabricCatalogs: FabricCatalog[] = [
  {
    id: 'velvet',
    name: { he: 'קטיפה', en: 'Velvet' },
    textureImage: tex('1620799140408-edc6dcb6d633'),
    fullCatalogImage: full('1620799140408-edc6dcb6d633'),
    description: { he: 'קטיפה רכה ויוקרתית', en: 'Soft, luxurious velvet' },
    colors: [
      { id: 'vl-beige', name: { he: 'בז׳', en: 'Beige' }, code: 'VL-101', hex: '#D8C3A5', status: 'available', popular: true },
      { id: 'vl-cream', name: { he: 'קרם', en: 'Cream' }, code: 'VL-102', hex: '#EFE6D5', status: 'available', popular: true },
      { id: 'vl-gray', name: { he: 'אפור', en: 'Gray' }, code: 'VL-103', hex: '#9A9A98', status: 'available', popular: true },
      { id: 'vl-navy', name: { he: 'כחול נייבי', en: 'Navy' }, code: 'VL-104', hex: '#2E3B55', status: 'available' },
      { id: 'vl-emerald', name: { he: 'ירוק אזמרגד', en: 'Emerald' }, code: 'VL-105', hex: '#2F5D50', status: 'out_of_stock' },
      { id: 'vl-blush', name: { he: 'ורוד עתיק', en: 'Blush' }, code: 'VL-106', hex: '#D8A7A0', status: 'available' },
    ],
  },
  {
    id: 'linen',
    name: { he: 'פשתן', en: 'Linen' },
    textureImage: tex('1586105251261-72a756497a11'),
    fullCatalogImage: full('1586105251261-72a756497a11'),
    description: { he: 'פשתן טבעי נושם', en: 'Natural, breathable linen' },
    colors: [
      { id: 'ln-white', name: { he: 'לבן', en: 'White' }, code: 'LN-201', hex: '#F4F1EA', status: 'available', popular: true },
      { id: 'ln-oat', name: { he: 'שיבולת שועל', en: 'Oat' }, code: 'LN-202', hex: '#D9CBB3', status: 'available', popular: true },
      { id: 'ln-taupe', name: { he: 'טאופ', en: 'Taupe' }, code: 'LN-203', hex: '#B3A493', status: 'available', popular: true },
      { id: 'ln-charcoal', name: { he: 'פחם', en: 'Charcoal' }, code: 'LN-204', hex: '#4A4843', status: 'available' },
      { id: 'ln-rust', name: { he: 'חלודה', en: 'Rust' }, code: 'LN-205', hex: '#B5663B', status: 'out_of_stock' },
    ],
  },
  {
    id: 'boucle',
    name: { he: 'בוקלה', en: 'Bouclé' },
    textureImage: tex('1615875605825-5eb9bb5d52ac'),
    fullCatalogImage: full('1615875605825-5eb9bb5d52ac'),
    description: { he: 'מרקם בוקלה עשיר', en: 'Rich textured bouclé' },
    colors: [
      { id: 'bc-ivory', name: { he: 'שנהב', en: 'Ivory' }, code: 'BC-301', hex: '#EDE7DA', status: 'available', popular: true },
      { id: 'bc-sand', name: { he: 'חול', en: 'Sand' }, code: 'BC-302', hex: '#D6C4A8', status: 'available', popular: true },
      { id: 'bc-mocha', name: { he: 'מוקה', en: 'Mocha' }, code: 'BC-303', hex: '#8B6F58', status: 'available' },
    ],
  },
  {
    id: 'leather',
    name: { he: 'עור', en: 'Leather' },
    textureImage: tex('1550831107-1553da8c8464'),
    fullCatalogImage: full('1550831107-1553da8c8464'),
    description: { he: 'עור איכותי', en: 'Premium full-grain leather' },
    colors: [
      { id: 'lt-cognac', name: { he: 'קוניאק', en: 'Cognac' }, code: 'LT-401', hex: '#8A4B2E', status: 'available', popular: true },
      { id: 'lt-black', name: { he: 'שחור', en: 'Black' }, code: 'LT-402', hex: '#23211F', status: 'available', popular: true },
      { id: 'lt-tan', name: { he: 'חום בהיר', en: 'Tan' }, code: 'LT-403', hex: '#C19A6B', status: 'available' },
    ],
  },
];

/** Returns a product-scoped copy of catalogs: only chosen catalogs, with the
 *  hidden colors removed and per-product out-of-stock applied. */
export function buildProductCatalogs(
  catalogIds: string[],
  overrides?: Record<string, { hidden?: string[]; outOfStock?: string[] }>,
): FabricCatalog[] {
  return catalogIds
    .map((id) => fabricCatalogs.find((c) => c.id === id))
    .filter(Boolean)
    .map((cat) => {
      const ov = overrides?.[cat!.id];
      const colors = cat!.colors
        .filter((c) => !ov?.hidden?.includes(c.id))
        .map((c) => ({
          ...c,
          status: ov?.outOfStock?.includes(c.id) ? ('out_of_stock' as const) : c.status,
        }));
      return { ...cat!, colors };
    });
}
