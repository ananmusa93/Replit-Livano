import type {
  FabricCatalog,
  FabricColor,
  ProductDetail,
  ConfiguratorGroup,
  ProductReview,
  ReviewSummary,
  ProductTab,
} from '@/lib/configurator/types';
import type { Product } from '@/lib/supabase/types';

/** Unsplash placeholder helper (same convention as lib/data/seed.ts). */
const u = (id: string, w = 1200) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

/* ── Fabric catalogs (master library copied per product) ───────────── */
type ColorDef = { he: string; en: string; hex: string; oos?: boolean; def?: boolean };

function buildColors(prefixHe: string, prefixEn: string, list: ColorDef[]): FabricColor[] {
  return list.map((c, i) => ({
    id: `${prefixEn.toLowerCase()}-${i + 1}`,
    name: { he: `${prefixHe} ${i + 1}`, en: `${prefixEn} ${i + 1}` },
    sub: { he: c.he, en: c.en },
    hex: c.hex,
    status: c.oos ? ('out_of_stock' as const) : ('available' as const),
    default: c.def,
  }));
}

const VELVET: FabricCatalog = {
  id: 'velvet',
  name: { he: 'קטיפה', en: 'Velvet' },
  colors: buildColors('קטיפה', 'Velvet', [
    { he: 'שנהב', en: 'Ivory', hex: '#e8d9c4' },
    { he: 'בז׳', en: 'Beige', hex: '#c69a74' },
    { he: 'טאופ', en: 'Taupe', hex: '#7a5439' },
    { he: 'אפור', en: 'Grey', hex: '#6f6862' },
    { he: 'ירוק זית', en: 'Olive Green', hex: '#4a4a2a', def: true },
    { he: 'פחם', en: 'Charcoal', hex: '#3a3330' },
  ]),
};

const LINEN: FabricCatalog = {
  id: 'linen',
  name: { he: 'פשתן', en: 'Linen' },
  colors: buildColors('פשתן', 'Linen', [
    { he: 'טבעי', en: 'Natural', hex: '#e7ddc9' },
    { he: 'חול', en: 'Sand', hex: '#d8c4a4' },
    { he: 'אבן', en: 'Stone', hex: '#b6ab98' },
    { he: 'חמרה', en: 'Clay', hex: '#b98b6a' },
    { he: 'מרווה', en: 'Sage', hex: '#9aa183' },
    { he: 'גרפיט', en: 'Graphite', hex: '#54514c' },
  ]),
};

const BOUCLE: FabricCatalog = {
  id: 'boucle',
  name: { he: 'בוקלה', en: 'Bouclé' },
  colors: buildColors('בוקלה', 'Bouclé', [
    { he: 'שמנת', en: 'Cream', hex: '#efe7d8' },
    { he: 'שיבולת', en: 'Oat', hex: '#ddcdb2' },
    { he: 'גמל', en: 'Camel', hex: '#c39a6b' },
    { he: 'חלוק', en: 'Pebble', hex: '#a99f92' },
    { he: 'אזוב', en: 'Moss', hex: '#7e8466', oos: true },
    { he: 'צפחה', en: 'Slate', hex: '#5b5f63' },
  ]),
};

const CHENILLE: FabricCatalog = {
  id: 'chenille',
  name: { he: 'שניל', en: 'Chenille' },
  colors: buildColors('שניל', 'Chenille', [
    { he: 'פנינה', en: 'Pearl', hex: '#ece4d6' },
    { he: 'חיטה', en: 'Wheat', hex: '#d6bd92' },
    { he: 'קקאו', en: 'Cocoa', hex: '#7c5a44' },
    { he: 'אפר', en: 'Ash', hex: '#9b948b' },
    { he: 'יער', en: 'Forest', hex: '#3f5341' },
    { he: 'אוניקס', en: 'Onyx', hex: '#322e2b' },
  ]),
};

const LEATHER: FabricCatalog = {
  id: 'leather',
  name: { he: 'עור', en: 'Leather' },
  colors: buildColors('עור', 'Leather', [
    { he: 'עצם', en: 'Bone', hex: '#e3d8c6' },
    { he: 'שזוף', en: 'Tan', hex: '#c08a55' },
    { he: 'קוניאק', en: 'Cognac', hex: '#8a4f2c' },
    { he: 'אפור', en: 'Grey', hex: '#7d756c' },
    { he: 'אספרסו', en: 'Espresso', hex: '#4a382c' },
    { he: 'שחור', en: 'Black', hex: '#26211d' },
  ]),
};

const BED_CATALOGS = [VELVET, LINEN, BOUCLE, CHENILLE, LEATHER];

/* ── Default bed configurator (CMS template) ───────────────────────── */
export function defaultBedGroups(): ConfiguratorGroup[] {
  return [
    {
      id: 'size',
      kind: 'size',
      title: { he: 'מידה', en: 'Size' },
      required: true,
      widthLabel: { he: 'רוחב המזרן', en: 'Mattress Width' },
      lengthLabel: { he: 'אורך המזרן', en: 'Mattress Length' },
      selectedLabel: { he: 'מידה נבחרת', en: 'Selected Size' },
      widths: [
        { cm: 120, priceDelta: 0 },
        { cm: 140, priceDelta: 600 },
        { cm: 160, priceDelta: 1100 },
        { cm: 180, priceDelta: 1600, default: true },
        { cm: 200, priceDelta: 2100 },
      ],
      lengths: [
        { cm: 190, priceDelta: 0 },
        { cm: 200, priceDelta: 0, default: true },
        { cm: 210, priceDelta: 200 },
      ],
      nameRules: [
        { maxWidthCm: 120, label: { he: 'יחיד', en: 'Single' } },
        { maxWidthCm: 140, label: { he: 'זוגי', en: 'Double' } },
        { maxWidthCm: 160, label: { he: 'קווין', en: 'Queen' } },
        { maxWidthCm: 180, label: { he: 'קינג', en: 'King' } },
        { maxWidthCm: 999, label: { he: 'סופר קינג', en: 'Super King' } },
      ],
    },
    {
      id: 'fabric',
      kind: 'fabric',
      title: { he: 'בד וצבע', en: 'Fabric & Color' },
      required: true,
      catalogPrompt: { he: 'בחר קטלוג בדים', en: 'Choose a Fabric Catalog' },
      catalogHint: { he: 'לחץ על שם קטלוג כדי לראות את הצבעים שלו.', en: 'Click a catalog name to view its colors.' },
      selectedLabel: { he: 'בד וצבע נבחרים', en: 'Selected Fabric & Color' },
      catalogs: BED_CATALOGS,
    },
    {
      id: 'addons',
      kind: 'addons',
      title: { he: 'תוספות', en: 'Add-ons' },
      items: [
        {
          id: 'storage',
          category: { he: 'אחסון', en: 'Storage' },
          icon: 'package',
          image: u('1558997519-83ea9252edf8', 400),
          title: { he: 'תא אחסון מתרומם', en: 'Lift-up storage box' },
          description: { he: 'אחסון מרווח מתחת למיטה, מושלם לתוספת מקום.', en: 'Spacious under-bed storage perfect for extra space.' },
          price: 500,
          defaultOn: true,
        },
        {
          id: 'mattress',
          category: { he: 'מזרן', en: 'Mattress' },
          icon: 'bed',
          image: u('1631049035182-249067d7618e', 400),
          title: { he: 'נוחות יוקרתית (180 × 200 ס״מ)', en: 'Luxe Comfort (180 × 200 cm)' },
          description: { he: 'קפיצים נפרדים | קושי בינוני\nגובה: 28 ס״מ', en: 'Pocket Spring | Medium Firm\nHeight: 28 cm' },
          price: 600,
          defaultOn: true,
          changeable: true,
          changeLabel: { he: 'החלף מזרן', en: 'Change Mattress' },
        },
      ],
    },
    {
      id: 'notes',
      kind: 'notes',
      title: { he: 'הערות', en: 'Notes' },
      placeholder: { he: 'הוסף בקשות מיוחדות או הערות לגבי ההזמנה...', en: 'Add any special requests or notes about your order...' },
    },
  ];
}

const BED_HIGHLIGHTS = [
  { he: 'ראש מיטה מעוקל ואלגנטי לנוחות מרבית', en: 'Elegant curved headboard for ultimate comfort' },
  { he: 'ריפוד איכותי בבד לבחירתך', en: 'High-quality upholstery in your chosen fabric' },
  { he: 'מסגרת עץ חזקה לאורך שנים', en: 'Sturdy wooden frame for long-lasting durability' },
  { he: 'עבודת יד עם תשומת לב לכל פרט', en: 'Handcrafted with attention to every detail' },
];

const BED_GALLERY = [
  u('1505693416388-ac5ce068fe85', 1200),
  u('1522771739844-6a9f6d5f14af', 1200),
  u('1631049307264-da0ec9d70304', 1200),
  u('1571508601891-ca5e7a713859', 1200),
  u('1556228453-efd6c1ff04f6', 1200),
];

const BED_REAL_HOMES = [
  u('1616594039964-ae9021a400a0', 600),
  u('1567538096630-e0c55bd6374c', 600),
  u('1540574163026-643ea20ade25', 600),
  u('1505693416388-ac5ce068fe85', 600),
  u('1571508601891-ca5e7a713859', 600),
  u('1631049307264-da0ec9d70304', 600),
];

const BED_REVIEWS: ProductReview[] = [
  {
    id: 'r1',
    name: 'Maya L.',
    rating: 5,
    text: { he: 'האיכות מדהימה! נראית אפילו יותר טוב במציאות.', en: 'The quality is amazing! It looks even better in person.' },
    images: [u('1616594039964-ae9021a400a0', 200), u('1505693416388-ac5ce068fe85', 200)],
  },
  {
    id: 'r2',
    name: 'Daniel S.',
    rating: 5,
    text: { he: 'התאמה אישית מושלמת ושירות לקוחות מעולה.', en: 'Perfect customization and great customer service.' },
    images: [u('1567538096630-e0c55bd6374c', 200)],
  },
  {
    id: 'r3',
    name: 'Roni B.',
    rating: 4,
    text: { he: 'אנחנו כל כך מרוצים מהמיטה החדשה. ממליצים בחום!', en: 'We are so happy with our new bed. Highly recommended!' },
    images: [u('1540574163026-643ea20ade25', 200)],
  },
];

const BED_REVIEW_SUMMARY: ReviewSummary = { average: 4.8, total: 9, counts: [7, 2, 0, 0, 0] };

function bedTabs(): ProductTab[] {
  return [
    {
      id: 'description',
      label: { he: 'תיאור', en: 'Description' },
      body: {
        he: 'מיטה מרופדת המשלבת עיצוב נצחי עם נוחות יוצאת דופן. הקימורים הרכים, החומרים האיכותיים והפרטים בעבודת יד הופכים אותה למוקד מושלם בכל חדר שינה מודרני.',
        en: 'An upholstered bed that combines timeless design with exceptional comfort. Its soft curves, premium materials, and handcrafted details make it the perfect centerpiece for any modern bedroom.',
      },
      bullets: BED_HIGHLIGHTS,
      showDimensions: true,
    },
    {
      id: 'dimensions',
      label: { he: 'מידות', en: 'Dimensions' },
      body: {
        he: 'הממדים משתנים בהתאם למידת המזרן הנבחרת. גובה ראש המיטה כ-110 ס״מ, עומק כולל כ-220 ס״מ.',
        en: 'Dimensions vary with the selected mattress size. Headboard height approx. 110 cm, total depth approx. 220 cm.',
      },
      showDimensions: true,
    },
    {
      id: 'materials',
      label: { he: 'חומרים ובד', en: 'Materials & Fabric' },
      body: {
        he: 'מסגרת עץ מלא, ריפוד קצף בצפיפות גבוהה, וכיסוי בד לבחירתך מתוך קטלוג הבדים. כל הבדים עמידים וקלים לתחזוקה.',
        en: 'Solid wood frame, high-density foam padding, and your choice of upholstery fabric from the catalog. All fabrics are durable and easy to maintain.',
      },
    },
    {
      id: 'care',
      label: { he: 'הוראות תחזוקה', en: 'Care Instructions' },
      body: {
        he: 'יש לנקות באמצעות מטלית יבשה או מעט לחה. להימנע מחומרי ניקוי חזקים ומחשיפה ישירה וממושכת לשמש.',
        en: 'Clean with a dry or slightly damp cloth. Avoid harsh cleaning agents and prolonged direct sunlight.',
      },
    },
    {
      id: 'delivery',
      label: { he: 'משלוח והרכבה', en: 'Delivery & Installation' },
      body: {
        he: 'זמן ייצור 7–14 ימי עסקים. המשלוח כולל הרכבה מלאה בבית הלקוח על ידי צוות מקצועי.',
        en: 'Production time 7–14 business days. Delivery includes full in-home assembly by a professional team.',
      },
    },
    {
      id: 'warranty',
      label: { he: 'אחריות', en: 'Warranty' },
      body: {
        he: 'אחריות יצרן לשנתיים על המסגרת והתפרים. אחריות אינה מכסה בלאי טבעי או נזק משימוש לא נכון.',
        en: '2-year manufacturer warranty on the frame and stitching. Warranty excludes natural wear or damage from misuse.',
      },
    },
    {
      id: 'additional',
      label: { he: 'מידע נוסף', en: 'Additional Info' },
      body: {
        he: 'ניתן להזמין במידות מותאמות אישית ובתוספות שונות. צרו קשר עם שירות הלקוחות לכל בקשה מיוחדת.',
        en: 'Custom sizes and add-ons are available. Contact customer service for any special request.',
      },
    },
  ];
}

/* ── Explicitly seeded products ────────────────────────────────────── */
export const productDetails: Record<string, ProductDetail> = {
  'sefron-bed': {
    id: 'p1',
    slug: 'sefron-bed',
    sku: 'BED-SEF-001',
    name: { he: 'מיטת ספרון', en: 'Sefron Upholstered Bed' },
    subtitle: { he: 'מיטה מרופדת', en: 'Upholstered bed' },
    description: {
      he: 'מיטת ספרון משלבת עיצוב נצחי עם נוחות יוצאת דופן. הקימורים הרכים, החומרים האיכותיים והפרטים בעבודת יד הופכים אותה למוקד מושלם בכל חדר שינה מודרני.',
      en: 'The Sefron bed combines timeless design with exceptional comfort. Its soft curves, premium materials, and handcrafted details make it the perfect centerpiece for any modern bedroom.',
    },
    basePrice: 4500,
    discountPct: 25,
    rating: 5,
    reviewCount: 12,
    gallery: BED_GALLERY,
    deliveryDays: 14,
    productionDays: [7, 14],
    highlights: BED_HIGHLIGHTS,
    realHomes: BED_REAL_HOMES,
    reviews: BED_REVIEWS,
    reviewSummary: BED_REVIEW_SUMMARY,
    tabs: bedTabs(),
    groups: defaultBedGroups(),
  },
};

/** Look up an explicitly seeded product detail. */
export function getSeedProductDetail(slug: string): ProductDetail | null {
  return productDetails[slug] ?? null;
}

/**
 * Build a usable ProductDetail from a catalog product (so every /product/[slug]
 * link renders) — applies the default bed configurator template.
 */
export function buildDetailFromCatalog(p: Product): ProductDetail {
  return {
    id: p.id,
    slug: p.slug,
    sku: `LV-${p.id.toUpperCase()}`,
    name: p.name,
    description: {
      he: 'מוצר בהתאמה אישית של ליבانو הום — בחר מידה, בד וצבע ותוספות לפי טעמך.',
      en: 'A customizable Livano Home piece — choose size, fabric, color and add-ons to your taste.',
    },
    basePrice: p.basePrice,
    discountPct: p.discountPct ?? null,
    rating: p.rating || 5,
    reviewCount: p.reviewCount || 0,
    gallery: [p.image, ...BED_GALLERY].filter(Boolean).slice(0, 5),
    deliveryDays: 14,
    productionDays: [7, 14],
    highlights: BED_HIGHLIGHTS,
    realHomes: BED_REAL_HOMES,
    reviews: BED_REVIEWS,
    reviewSummary: BED_REVIEW_SUMMARY,
    tabs: bedTabs(),
    groups: defaultBedGroups(),
  };
}
