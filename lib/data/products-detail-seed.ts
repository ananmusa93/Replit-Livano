import type { ProductDetail } from '@/lib/configurator/types';
import { buildProductCatalogs } from './fabric-catalogs';

/**
 * Sample fully-configured products (bed, sofa, chair) exercising every group
 * kind in the engine. Mirrors how the admin/CMS will later assign option groups
 * per product type. Keyed by slug for O(1) lookup.
 */

const u = (id: string, w = 1000) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

const deliveryFaq = [
  {
    q: { he: 'כמה זמן לוקח המשלוח?', en: 'How long is delivery?' },
    a: { he: 'בין 21 ל-35 ימי עסקים, כולל הרכבה.', en: '21–35 business days, assembly included.' },
  },
  {
    q: { he: 'האם ההרכבה כלולה?', en: 'Is assembly included?' },
    a: { he: 'כן, ההרכבה כלולה בכל הזמנה ברחבי הארץ.', en: 'Yes, assembly is included nationwide.' },
  },
  {
    q: { he: 'האם ניתן להחזיר מוצר מותאם אישית?', en: 'Can a customized item be returned?' },
    a: { he: 'מוצרים מותאמים אישית ניתנים להחזרה רק במקרה של פגם ייצור.', en: 'Customized items can be returned only for manufacturing defects.' },
  },
];

const SEFRON_BED: ProductDetail = {
  id: 'p1',
  slug: 'sefron-bed',
  type: 'bed',
  sku: 'BED-SEF-001',
  name: { he: 'מיטת ספרון', en: 'Sefron Bed' },
  subtitle: { he: 'מיטה מרופדת', en: 'Upholstered bed' },
  description: {
    he: 'מיטת ספרון משלבת קווים נקיים עם ריפוד יוקרתי. ראש מיטה מרופד גבוה, מסגרת מחוזקת, וזמינה בכל המידות עם אפשרות אחסון ומזרן תואם.',
    en: 'The Sefron bed pairs clean lines with a plush upholstered headboard. Reinforced frame, available in all sizes, with optional storage and a matched mattress.',
  },
  basePrice: 4500,
  discountPct: 33,
  rating: 5,
  reviewCount: 12,
  gallery: [u('1505693416388-ac5ce068fe85'), u('1522771739844-6a9f6d5f14af'), u('1631049307264-da0ec9d70304'), u('1571508601891-ca5e7a713859')],
  deliveryDays: 28,
  groups: [
    {
      id: 'bed-size',
      kind: 'bed-size',
      title: { he: 'בחר מידת מיטה', en: 'Choose bed size' },
      required: true,
      widths: [
        { id: 'w120', label: { he: 'יחיד', en: 'Single' }, cm: 120, priceDelta: 0 },
        { id: 'w140', label: { he: 'זוגי', en: 'Double' }, cm: 140, priceDelta: 600 },
        { id: 'w160', label: { he: 'קווין', en: 'Queen' }, cm: 160, priceDelta: 1100 },
        { id: 'w180', label: { he: 'קינג', en: 'King' }, cm: 180, priceDelta: 1600 },
        { id: 'w200', label: { he: 'קליפורניה קינג', en: 'California King' }, cm: 200, priceDelta: 2100 },
      ],
      lengths: [
        { id: 'l190', label: { he: '190 ס״מ', en: '190 cm' }, cm: 190 },
        { id: 'l200', label: { he: '200 ס״מ', en: '200 cm' }, cm: 200 },
      ],
      sizeLabels: [
        { widthCm: 120, lengthCm: 190, label: { he: 'יחיד', en: 'Single' } },
        { widthCm: 120, lengthCm: 200, label: { he: 'יחיד', en: 'Single' } },
        { widthCm: 140, lengthCm: 190, label: { he: 'זוגי', en: 'Double' } },
        { widthCm: 140, lengthCm: 200, label: { he: 'זוגי', en: 'Double' } },
        { widthCm: 160, lengthCm: 190, label: { he: 'קווין', en: 'Queen' } },
        { widthCm: 160, lengthCm: 200, label: { he: 'קווין', en: 'Queen' } },
        { widthCm: 180, lengthCm: 190, label: { he: 'קינג', en: 'King' } },
        { widthCm: 180, lengthCm: 200, label: { he: 'קינג', en: 'King' } },
        { widthCm: 200, lengthCm: 190, label: { he: 'קליפורניה קינג', en: 'California King' } },
        { widthCm: 200, lengthCm: 200, label: { he: 'קליפורניה קינג', en: 'California King' } },
      ],
    },
    {
      id: 'fabric',
      kind: 'fabric',
      title: { he: 'בד וצבע', en: 'Fabric & color' },
      required: true,
      catalogs: buildProductCatalogs(['velvet', 'linen', 'boucle'], {
        velvet: { outOfStock: ['vl-emerald'] },
      }),
    },
    {
      id: 'storage',
      kind: 'addon-toggle',
      title: { he: 'תא אחסון מתרומם', en: 'Lift-up storage box' },
      description: { he: 'אחסון מרווח מתחת למיטה — מושלם לתוספת מקום.', en: 'Spacious under-bed storage, perfect for extra space.' },
      price: 500,
      previewImage: u('1594224457860-23f57dc1b6a3', 700),
    },
    {
      id: 'mattress',
      kind: 'addon-mattress',
      title: { he: 'הוספת מזרן', en: 'Add a mattress' },
      types: [
        { id: 'm-pocket', name: { he: 'מזרן קפיצים נפרדים', en: 'Pocket-spring mattress' }, image: u('1631049035182-249067d7618e', 600), price: 1200, widthIds: ['w120', 'w140', 'w160', 'w180', 'w200'], description: { he: 'תמיכה מיטבית', en: 'Optimal support' } },
        { id: 'm-memory', name: { he: 'מזרן זיכרון', en: 'Memory-foam mattress' }, image: u('1505693314120-0d443867891c', 600), price: 1600, widthIds: ['w140', 'w160', 'w180', 'w200'], description: { he: 'נוחות עוטפת', en: 'Enveloping comfort' } },
        { id: 'm-hybrid', name: { he: 'מזרן היברידי', en: 'Hybrid mattress' }, image: u('1592789705501-f9ae4287c4cf', 600), price: 2100, widthIds: ['w160', 'w180', 'w200'], description: { he: 'השילוב המושלם', en: 'Best of both' } },
      ],
    },
    {
      id: 'notes',
      kind: 'notes',
      title: { he: 'הערות מיוחדות', en: 'Special notes' },
      placeholder: { he: 'מידות מותאמות, הוראות משלוח, בקשות מיוחדות...', en: 'Custom measurements, delivery instructions, special requests...' },
    },
  ],
  tabs: [
    { id: 'dims', kind: 'dimensions', title: { he: 'מידות', en: 'Dimensions' }, images: [u('1556228720-195a672e8a03', 900), u('1556228453-efd6c1ff04f6', 900)], content: { he: 'גובה ראש מיטה: 120 ס״מ. גובה כללי: 35 ס״מ מהרצפה.', en: 'Headboard height: 120 cm. Frame height: 35 cm off the floor.' } },
    { id: 'warranty', kind: 'rich', title: { he: 'אחריות', en: 'Warranty' }, content: { he: 'אחריות יצרן ל-5 שנים על המסגרת.', en: '5-year manufacturer warranty on the frame.' } },
    { id: 'care', kind: 'rich', title: { he: 'הוראות טיפול', en: 'Care instructions' }, content: { he: 'ניקוי יבש בלבד לבדים. הימנעו מחשיפה ישירה לשמש.', en: 'Dry-clean fabrics only. Avoid direct sunlight.' } },
    { id: 'delivery', kind: 'rich', title: { he: 'משלוח והרכבה', en: 'Delivery & installation' }, content: { he: 'משלוח והרכבה חינם בכל הארץ.', en: 'Free nationwide delivery and assembly.' } },
  ],
  faq: deliveryFaq,
};

const SNUG_SOFA: ProductDetail = {
  id: 'p3',
  slug: 'snug-sofa',
  type: 'sofa',
  sku: 'SOF-SNG-003',
  name: { he: 'ספת Snug', en: 'Snug Sofa' },
  subtitle: { he: 'ספה מודולרית', en: 'Modular sofa' },
  description: {
    he: 'ספת Snug מודולרית — בנו את התצורה המושלמת מיחידות בודדות, פינתיות ושזלונג. ריפוד פרימיום וזמינות בכל קטלוגי הבדים.',
    en: 'The modular Snug sofa — build your perfect configuration from seats, corners and chaise pieces. Premium upholstery across all fabric catalogs.',
  },
  basePrice: 6200,
  rating: 5,
  reviewCount: 21,
  gallery: [u('1555041469-a586c61ea9bc'), u('1567538096630-e0c55bd6374c'), u('1540574163026-643ea20ade25')],
  deliveryDays: 32,
  groups: [
    {
      id: 'pieces',
      kind: 'sofa-pieces',
      title: { he: 'בחר חלקי ספה', en: 'Choose sofa pieces' },
      required: true,
      pieces: [
        { id: 's1', name: { he: 'מושב בודד', en: '1 Seater' }, image: u('1567538096630-e0c55bd6374c', 500), price: 1800, dims: { length: 90, depth: 95, height: 85 } },
        { id: 's2', name: { he: 'דו-מושבי', en: '2 Seater' }, image: u('1555041469-a586c61ea9bc', 500), price: 3200, dims: { length: 160, depth: 95, height: 85 } },
        { id: 's3', name: { he: 'תלת-מושבי', en: '3 Seater' }, image: u('1493663284031-b7e3aefcae8e', 500), price: 4400, dims: { length: 220, depth: 95, height: 85 }, customDims: { length: [200, 260], depth: [90, 105], height: [80, 90] } },
        { id: 'corner', name: { he: 'פינה L', en: 'L Corner' }, image: u('1540574163026-643ea20ade25', 500), price: 5200, dims: { length: 260, depth: 160, height: 85 }, needsOrientation: true, customDims: { length: [240, 300], depth: [150, 180], height: [80, 90] } },
        { id: 'ottoman', name: { he: 'הדום', en: 'Ottoman' }, image: u('1532372320572-cda25653a26d', 500), price: 1100, dims: { length: 80, depth: 80, height: 42 } },
      ],
    },
    {
      id: 'fabric',
      kind: 'fabric',
      title: { he: 'בד וצבע', en: 'Fabric & color' },
      required: true,
      catalogs: buildProductCatalogs(['velvet', 'linen', 'boucle', 'leather'], {
        linen: { outOfStock: ['ln-rust'] },
      }),
    },
    {
      id: 'storage',
      kind: 'addon-toggle',
      title: { he: 'אחסון תחת המושב', en: 'Under-seat storage' },
      description: { he: 'תא אחסון נסתר תחת מושבי הספה.', en: 'Hidden storage under the sofa seats.' },
      price: 700,
      previewImage: u('1594224457860-23f57dc1b6a3', 700),
    },
    {
      id: 'notes',
      kind: 'notes',
      title: { he: 'הערות מיוחדות', en: 'Special notes' },
      placeholder: { he: 'בקשות מיוחדות, הוראות גישה...', en: 'Special requests, access instructions...' },
    },
  ],
  tabs: [
    { id: 'dims', kind: 'dimensions', title: { he: 'מידות', en: 'Dimensions' }, images: [u('1556228720-195a672e8a03', 900)], content: { he: 'עומק מושב: 60 ס״מ. גובה משענת: 85 ס״מ.', en: 'Seat depth: 60 cm. Backrest height: 85 cm.' } },
    { id: 'warranty', kind: 'rich', title: { he: 'אחריות', en: 'Warranty' }, content: { he: 'אחריות 5 שנים על השלד.', en: '5-year frame warranty.' } },
    { id: 'care', kind: 'rich', title: { he: 'הוראות טיפול', en: 'Care instructions' }, content: { he: 'שאיבת אבק שבועית; ניקוי כתמים מיידי.', en: 'Weekly vacuuming; spot-clean immediately.' } },
  ],
  faq: deliveryFaq,
};

const HARA_CHAIR: ProductDetail = {
  id: 'p7',
  slug: 'hara-chair',
  type: 'chair',
  sku: 'CHR-HRA-007',
  name: { he: 'כורסת הרה', en: 'Hara Chair' },
  subtitle: { he: 'כורסת מבטא', en: 'Accent chair' },
  description: {
    he: 'כורסת הרה — כורסת מבטא אלגנטית עם שלדת עץ מלא ומגוון גימורים. בחרו בד, צבע וגוון שלדה.',
    en: 'The Hara accent chair — an elegant solid-wood frame in a choice of finishes. Pick your fabric, color and frame finish.',
  },
  basePrice: 680,
  rating: 4,
  reviewCount: 5,
  gallery: [u('1592078615290-033ee584e267'), u('1503602642458-232111445657'), u('1567016432779-094069958ea5')],
  deliveryDays: 21,
  groups: [
    {
      id: 'fabric',
      kind: 'fabric',
      title: { he: 'בד וצבע', en: 'Fabric & color' },
      required: true,
      catalogs: buildProductCatalogs(['velvet', 'boucle', 'leather']),
    },
    {
      id: 'frame',
      kind: 'frame-color',
      title: { he: 'גוון השלדה', en: 'Frame finish' },
      required: true,
      swatches: [
        { id: 'f-black', name: { he: 'שחור', en: 'Black' }, hex: '#23211F', priceDelta: 0 },
        { id: 'f-walnut', name: { he: 'אגוז', en: 'Walnut' }, hex: '#5C4033', priceDelta: 80 },
        { id: 'f-oak', name: { he: 'אלון', en: 'Oak' }, hex: '#C19A6B', priceDelta: 80 },
        { id: 'f-white', name: { he: 'לבן', en: 'White' }, hex: '#EFece6', priceDelta: 60 },
      ],
    },
    {
      id: 'notes',
      kind: 'notes',
      title: { he: 'הערות מיוחדות', en: 'Special notes' },
    },
  ],
  tabs: [
    { id: 'dims', kind: 'dimensions', title: { he: 'מידות', en: 'Dimensions' }, images: [u('1556228720-195a672e8a03', 900)], content: { he: 'רוחב: 70 ס״מ. עומק: 75 ס״מ. גובה: 80 ס״מ.', en: 'Width: 70 cm. Depth: 75 cm. Height: 80 cm.' } },
    { id: 'warranty', kind: 'rich', title: { he: 'אחריות', en: 'Warranty' }, content: { he: 'אחריות שנתיים.', en: '2-year warranty.' } },
  ],
  faq: deliveryFaq,
};

export const productDetails: Record<string, ProductDetail> = {
  'sefron-bed': SEFRON_BED,
  'snug-sofa': SNUG_SOFA,
  'hara-chair': HARA_CHAIR,
};

export function getSeedProductDetail(slug: string): ProductDetail | null {
  return productDetails[slug] ?? null;
}
