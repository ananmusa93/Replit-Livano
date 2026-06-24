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
type ColorDef = { code: string; he: string; en: string; hex: string; oos?: boolean; def?: boolean };

function buildColors(catalogId: string, list: ColorDef[]): FabricColor[] {
  return list.map((c) => ({
    id: `${catalogId}-${c.code}`,
    code: c.code,
    name: { he: c.he, en: c.en },
    hex: c.hex,
    status: c.oos ? ('out_of_stock' as const) : ('available' as const),
    default: c.def,
  }));
}

const ASIA: FabricCatalog = {
  id: 'asia',
  name: { he: 'אסיה', en: 'Asia' },
  description: {
    he: 'בד רך ועמיד עם מרקם טבעי. נוח, נושם וקל לתחזוקה.',
    en: 'Soft and durable fabric with a natural texture. Comfortable, breathable and easy to maintain.',
  },
  tags: [
    { he: 'מגע רך', en: 'Soft Touch' },
    { he: 'עמיד', en: 'Durable' },
    { he: 'קל לניקוי', en: 'Easy Clean' },
  ],
  fullImage: u('1620799139507-2a76f79a2f4d', 800),
  colors: buildColors('asia', [
    { code: '01', he: 'לבן שבור', en: 'Off White', hex: '#efe9df' },
    { code: '02', he: 'בז׳', en: 'Beige', hex: '#d8c4a8' },
    { code: '03', he: 'אפור בהיר', en: 'Light Grey', hex: '#c9c7c2' },
    { code: '04', he: 'בז׳ בהיר', en: 'Light Beige', hex: '#c9b89a' },
    { code: '05', he: 'חול', en: 'Sand', hex: '#a98765', def: true },
    { code: '06', he: 'טאופ', en: 'Taupe', hex: '#8b6f54' },
    { code: '07', he: 'טאופ כהה', en: 'Dark Taupe', hex: '#6a513c' },
    { code: '08', he: 'אפור כהה', en: 'Dark Grey', hex: '#4f4d4b', oos: true },
    { code: '09', he: 'אפור בהיר', en: 'Light Grey', hex: '#b8b6b1' },
    { code: '10', he: 'אפור', en: 'Grey', hex: '#8a8782' },
    { code: '11', he: 'אפור קרח', en: 'Ice Grey', hex: '#dcdcd8' },
    { code: '12', he: 'תכלת', en: 'Light Blue', hex: '#a9c3cf' },
    { code: '13', he: 'חרדל', en: 'Mustard', hex: '#d6a73a' },
    { code: '14', he: 'ורוד', en: 'Pink', hex: '#e6a8a0' },
    { code: '15', he: 'אלמוג', en: 'Coral', hex: '#d9533a', oos: true },
    { code: '16', he: 'אפור כחלחל', en: 'Blue Grey', hex: '#5e6f78' },
    { code: '17', he: 'טורקיז', en: 'Aqua', hex: '#2f8e8a' },
    { code: '18', he: 'ירוק כהה', en: 'Dark Green', hex: '#1f3a36' },
  ]),
};

const BUCKLEY: FabricCatalog = {
  id: 'buckley',
  name: { he: 'באקלי', en: 'Buckley' },
  description: {
    he: 'קטיפה איכותית עם ברק עשיר ומגע רך. מראה יוקרתי ועמידות גבוהה.',
    en: 'Premium velvet with a rich sheen and soft hand-feel. Luxurious appearance with great durability.',
  },
  tags: [
    { he: 'קטיפה', en: 'Velvet' },
    { he: 'פרימיום', en: 'Premium' },
    { he: 'דוחה כתמים', en: 'Stain Resist' },
  ],
  fullImage: u('1567225557594-88d73e55f2cb', 800),
  colors: buildColors('buckley', [
    { code: '01', he: 'שנהב', en: 'Ivory', hex: '#e8d9c4' },
    { code: '02', he: 'בז׳', en: 'Beige', hex: '#c69a74' },
    { code: '03', he: 'טאופ', en: 'Taupe', hex: '#7a5439' },
    { code: '04', he: 'אפור', en: 'Grey', hex: '#6f6862' },
    { code: '05', he: 'ירוק זית', en: 'Olive Green', hex: '#4a4a2a' },
    { code: '06', he: 'פחם', en: 'Charcoal', hex: '#3a3330', oos: true },
  ]),
};

const ROYAL_VELVET: FabricCatalog = {
  id: 'royal-velvet',
  name: { he: 'קטיפה מלכותית', en: 'Royal Velvet' },
  description: {
    he: 'קטיפה עמוקת מוך בגימור מלכותי. רכה ומושלמת לפריטים בולטים.',
    en: 'Deep-pile velvet with a regal finish. Soft, plush and perfect for statement pieces.',
  },
  tags: [
    { he: 'רך ועשיר', en: 'Plush' },
    { he: 'מגע רך', en: 'Soft Touch' },
    { he: 'יוקרה', en: 'Luxury' },
  ],
  fullImage: u('1616627561950-9f746e330187', 800),
  colors: buildColors('royal-velvet', [
    { code: '01', he: 'שמפניה', en: 'Champagne', hex: '#d8c39a' },
    { code: '02', he: 'ורד', en: 'Rose', hex: '#b97a7a' },
    { code: '03', he: 'אמרלד', en: 'Emerald', hex: '#1f5a48' },
    { code: '04', he: 'נייבי', en: 'Navy', hex: '#1f2c4a' },
    { code: '05', he: 'בורדו', en: 'Burgundy', hex: '#5a1f2a' },
  ]),
};

const LINEN_STYLE: FabricCatalog = {
  id: 'linen-style',
  name: { he: 'סגנון פשתן', en: 'Linen Style' },
  description: {
    he: 'מראה פשתן טבעי. נושם, קליל ונצחי.',
    en: 'Natural linen-look weave. Breathable, casual and timeless.',
  },
  tags: [
    { he: 'נושם', en: 'Breathable' },
    { he: 'טבעי', en: 'Natural' },
    { he: 'מגע רך', en: 'Soft Touch' },
  ],
  fullImage: u('1604147706283-d7119b5b822c', 800),
  colors: buildColors('linen-style', [
    { code: '01', he: 'טבעי', en: 'Natural', hex: '#d9cdb6' },
    { code: '02', he: 'אבן', en: 'Stone', hex: '#a89f8b' },
    { code: '03', he: 'צפחה', en: 'Slate', hex: '#6c7079' },
    { code: '04', he: 'אינדיגו', en: 'Indigo', hex: '#3a4a66' },
  ]),
};

const SOFT_TOUCH: FabricCatalog = {
  id: 'soft-touch',
  name: { he: 'מגע רך', en: 'Soft Touch' },
  description: {
    he: 'מיקרופייבר רך במיוחד עם מגע קטיפתי ומשטח קל לניקוי.',
    en: 'Ultra-soft microfibre with a velvety hand-feel and easy-clean surface.',
  },
  tags: [
    { he: 'מגע רך', en: 'Soft Touch' },
    { he: 'קל לניקוי', en: 'Easy Clean' },
    { he: 'ידידותי לחיות מחמד', en: 'Pet Friendly' },
  ],
  fullImage: u('1620799139507-2a76f79a2f4d', 800),
  colors: buildColors('soft-touch', [
    { code: '01', he: 'שמנת', en: 'Cream', hex: '#ecdfc8' },
    { code: '02', he: 'מוקה', en: 'Mocha', hex: '#7a5a44' },
    { code: '03', he: 'גרפיט', en: 'Graphite', hex: '#3d3a38' },
  ]),
};

const BED_CATALOGS = [ASIA, BUCKLEY, ROYAL_VELVET, LINEN_STYLE, SOFT_TOUCH];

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
      allowOther: true,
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
        },
        {
          id: 'mattress',
          category: { he: 'מזרן', en: 'Mattress' },
          icon: 'bed',
          image: u('1631049035182-249067d7618e', 400),
          title: { he: 'נוחות יוקרתית (180 × 200 ס״מ)', en: 'Luxe Comfort (180 × 200 cm)' },
          description: { he: 'קפיצים נפרדים | קושי בינוני\nגובה: 28 ס״מ', en: 'Pocket Spring | Medium Firm\nHeight: 28 cm' },
          price: 600,
          picker: true,
          addLabel: { he: 'הוסף מזרן', en: 'Add Mattress' },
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
    city: 'תל אביב',
    rating: 5,
    text: { he: 'האיכות מדהימה! נראית אפילו יותר טוב במציאות.', en: 'The quality is amazing! It looks even better in person.' },
    images: [u('1616594039964-ae9021a400a0', 200), u('1505693416388-ac5ce068fe85', 200)],
  },
  {
    id: 'r2',
    name: 'Daniel S.',
    city: 'חיפה',
    rating: 5,
    text: { he: 'התאמה אישית מושלמת ושירות לקוחות מעולה.', en: 'Perfect customization and great customer service.' },
    images: [u('1567538096630-e0c55bd6374c', 200)],
  },
  {
    id: 'r3',
    name: 'Roni B.',
    city: 'ירושלים',
    rating: 4,
    text: { he: 'אנחנו כל כך מרוצים מהמיטה החדשה. ממליצים בחום!', en: 'We are so happy with our new bed. Highly recommended!' },
    images: [u('1540574163026-643ea20ade25', 200)],
  },
  {
    id: 'r4',
    name: 'Sara K.',
    city: 'באר שבע',
    rating: 5,
    text: { he: 'עבודת גימור יפהפייה, המשלוח היה מהיר וחלק.', en: 'Beautiful craftsmanship, delivery was quick and smooth.' },
  },
  {
    id: 'r5',
    name: 'Omar T.',
    city: 'נצרת',
    rating: 5,
    text: { he: 'הבד מרגיש יוקרתי והצבע תאם בדיוק למה שבחרתי.', en: 'Fabric feels premium and the color matched exactly what I picked.' },
  },
  {
    id: 'r6',
    name: 'Lina M.',
    city: 'נתניה',
    rating: 4,
    text: { he: 'אפשרות האחסון היא שינוי משמעותי לחדר שינה קטן.', en: 'Storage option is a game changer for a small bedroom.' },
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
