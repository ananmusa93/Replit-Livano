import type {
  Announcement,
  BlogPost,
  Category,
  Collection,
  HeroSlide,
  InstagramPost,
  Product,
  ShopByLook,
  Testimonial,
  UgcPreview,
} from '@/lib/supabase/types';

/** Unsplash placeholder helper (testing only; swappable via admin later). */
const u = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const heroSlides: HeroSlide[] = [
  {
    id: 'hero-1',
    image: u('1616594039964-ae9021a400a0', 1920),
    headline: { he: 'הפכו את החלל שלכם עם ריהוט על-זמני', en: 'Transform your space with timeless furniture' },
    subhead: {
      he: 'עיצובים יוקרתיים בעבודת יד, מותאמים אישית לבית שלכם.',
      en: 'Handcrafted luxury designs, customized for your home.',
    },
    ctaPrimary: { label: { he: 'קנה עכשיו', en: 'Shop now' }, href: '/shop' },
    ctaSecondary: { label: { he: 'גלה קולקציות', en: 'Explore collections' }, href: '/rooms' },
  },
  {
    id: 'hero-2',
    image: u('1618221195710-dd6b41faaea6', 1920),
    headline: { he: 'נוחות שפוגשת עיצוב', en: 'Comfort meets design' },
    subhead: {
      he: 'ספות, מיטות ושולחנות שנבנים סביב סגנון החיים שלכם.',
      en: 'Sofas, beds and tables built around your lifestyle.',
    },
    ctaPrimary: { label: { he: 'קנה עכשיו', en: 'Shop now' }, href: '/shop' },
    ctaSecondary: { label: { he: 'הסיפור שלנו', en: 'Our story' }, href: '/about' },
  },
];

export const announcements: Announcement[] = [
  { id: 'a1', text: { he: 'משלוח חינם בהזמנות מעל ₪506', en: 'Free shipping on orders over ₪506' } },
  { id: 'a2', text: { he: 'עד 50% הנחה על פריטים נבחרים', en: 'Up to 50% off selected items' } },
  { id: 'a3', text: { he: 'תשלום עד 12 תשלומים ללא ריבית', en: 'Up to 12 interest-free installments' } },
  { id: 'a4', text: { he: 'ייצור בעבודת יד בישראל', en: 'Handcrafted in Israel' } },
];

export const categories: Category[] = [
  { id: 'c1', slug: 'dining-tables', name: { he: 'שולחנות אוכל', en: 'Dining Tables' }, image: u('1577140917170-285929fb55b7'), productCount: 24, position: 1 },
  { id: 'c2', slug: 'chairs', name: { he: 'כסאות', en: 'Chairs' }, image: u('1592078615290-033ee584e267'), productCount: 38, position: 2 },
  { id: 'c3', slug: 'tv-units', name: { he: 'יחידות טלוויזיה', en: 'TV Units' }, image: u('1593359677879-a4bb92f829d1'), productCount: 16, position: 3 },
  { id: 'c4', slug: 'sofas', name: { he: 'ספות', en: 'Sofas' }, image: u('1555041469-a586c61ea9bc'), productCount: 42, position: 4 },
  { id: 'c5', slug: 'beds', name: { he: 'מיטות', en: 'Beds' }, image: u('1505693416388-ac5ce068fe85'), productCount: 29, position: 5 },
  { id: 'c6', slug: 'nightstands', name: { he: 'שידות לילה', en: 'Nightstands' }, image: u('1567016432779-094069958ea5'), productCount: 18, position: 6 },
  { id: 'c7', slug: 'dressers', name: { he: 'שידות', en: 'Dressers' }, image: u('1556228453-efd6c1ff04f6'), productCount: 21, position: 7 },
  { id: 'c8', slug: 'coffee-tables', name: { he: 'שולחנות קפה', en: 'Coffee Tables' }, image: u('1532372320572-cda25653a26d'), productCount: 15, position: 8 },
  { id: 'c9', slug: 'vanities', name: { he: 'שולחנות איפור', en: 'Makeup Vanities' }, image: u('1595428774223-ef52624120d2'), productCount: 9, position: 9 },
  { id: 'c10', slug: 'storage', name: { he: 'אחסון', en: 'Storage' }, image: u('1594224457860-23f57dc1b6a3'), productCount: 27, position: 10 },
];

export const bestSellers: Product[] = [
  { id: 'p1', slug: 'sefron-bed', name: { he: 'מיטת ספרון', en: 'Sefron Bed' }, image: u('1505693416388-ac5ce068fe85'), basePrice: 4500, discountPct: 33, rating: 5, reviewCount: 12, isBestSeller: true },
  { id: 'p2', slug: 'velvet-bed', name: { he: 'מיטת קטיפה', en: 'Velvet Bed' }, image: u('1522771739844-6a9f6d5f14af'), basePrice: 5200, discountPct: 50, rating: 4, reviewCount: 8, isBestSeller: true },
  { id: 'p3', slug: 'snug-sofa', name: { he: 'ספת Snug', en: 'Snug Sofa' }, image: u('1555041469-a586c61ea9bc'), basePrice: 6200, rating: 5, reviewCount: 21, isBestSeller: true },
  { id: 'p4', slug: 'cloud-bed', name: { he: 'מיטת ענן', en: 'Cloud Bed' }, image: u('1631049307264-da0ec9d70304'), basePrice: 3900, discountPct: 8, rating: 4, reviewCount: 6, isBestSeller: true },
  { id: 'p5', slug: 'vea-bed', name: { he: 'מיטת Vea', en: 'Vea Bed' }, image: u('1571508601891-ca5e7a713859'), basePrice: 6299, rating: 5, reviewCount: 17, isBestSeller: true },
  { id: 'p6', slug: 'lr-coffee-table', name: { he: 'שולחן קפה LR', en: 'LR Coffee Table' }, image: u('1532372320572-cda25653a26d'), basePrice: 449, rating: 5, reviewCount: 9, isBestSeller: true },
  { id: 'p7', slug: 'hara-chair', name: { he: 'כורסת הרה', en: 'Hara Chair' }, image: u('1592078615290-033ee584e267'), basePrice: 680, rating: 4, reviewCount: 5, isBestSeller: true },
  { id: 'p8', slug: 'noka-chair', name: { he: 'כסא נוקה', en: 'Noka Chair' }, image: u('1503602642458-232111445657'), basePrice: 750, rating: 5, reviewCount: 11, isBestSeller: true },
];

export const collections: Collection[] = [
  { id: 'col1', slug: 'bedroom', title: { he: 'קולקציית חדר שינה', en: 'Bedroom Collection' }, image: u('1616594039964-ae9021a400a0', 1200) },
  { id: 'col2', slug: 'living-room', title: { he: 'קולקציית סלון', en: 'Living Room Collection' }, image: u('1567538096630-e0c55bd6374c', 1200) },
  { id: 'col3', slug: 'dining', title: { he: 'קולקציית פינת אוכל', en: 'Dining Collection' }, image: u('1540574163026-643ea20ade25', 1200) },
];

export const testimonials: Testimonial[] = [
  { id: 't1', author: 'נועה ל.', rating: 5, body: { he: 'איכות יוצאת דופן והרכבה מהירה. הספה משדרגת את כל הסלון.', en: 'Exceptional quality and quick assembly. The sofa transformed our living room.' } },
  { id: 't2', author: 'דניאל מ.', rating: 5, body: { he: 'שירות מעולה והתאמה אישית בדיוק כמו שרצינו. מומלץ בחום.', en: 'Great service and customization exactly as we wanted. Highly recommended.' } },
  { id: 't3', author: 'יעל ק.', rating: 4, body: { he: 'מיטה מהממת, חומרים פרימיום. המשלוח הגיע בזמן.', en: 'Stunning bed, premium materials. Delivery arrived on time.' } },
];

export const blogPosts: BlogPost[] = [
  { id: 'b1', slug: 'style-tv-unit', title: { he: 'דרכים קלות לעצב את יחידת הטלוויזיה', en: 'Easy ways to style your TV unit' }, excerpt: { he: 'טיפים מעשיים לשדרוג פינת הטלוויזיה בסלון.', en: 'Practical tips to elevate your living-room TV corner.' }, cover: u('1593359677879-a4bb92f829d1', 800), date: '2026-06-02' },
  { id: 'b2', slug: 'cozy-modern-decor', title: { he: 'מראה חמים ומודרני לבית', en: 'A cozy, modern look for your home' }, excerpt: { he: 'איך לשלב חמימות ועיצוב נקי באותו חלל.', en: 'How to combine warmth and clean design in one space.' }, cover: u('1567538096630-e0c55bd6374c', 800), date: '2026-05-21' },
  { id: 'b3', slug: 'small-bedroom-ideas', title: { he: 'רעיונות לחדר שינה קטן', en: 'Ideas for a small bedroom' }, excerpt: { he: 'פתרונות אחסון חכמים ועיצוב שמרחיב את החלל.', en: 'Smart storage and design that expands the space.' }, cover: u('1505693416388-ac5ce068fe85', 800), date: '2026-05-10' },
];

export const instagramPosts: InstagramPost[] = [
  { id: 'ig1', image: u('1586023492125-27b2c045efd7', 400), href: 'https://instagram.com/livanohome.il' },
  { id: 'ig2', image: u('1524758631624-e2822e304c36', 400), href: 'https://instagram.com/livanohome.il' },
  { id: 'ig3', image: u('1555041469-a586c61ea9bc', 400), href: 'https://instagram.com/livanohome.il' },
  { id: 'ig4', image: u('1567538096630-e0c55bd6374c', 400), href: 'https://instagram.com/livanohome.il' },
  { id: 'ig5', image: u('1505693416388-ac5ce068fe85', 400), href: 'https://instagram.com/livanohome.il' },
  { id: 'ig6', image: u('1540574163026-643ea20ade25', 400), href: 'https://instagram.com/livanohome.il' },
  { id: 'ig7', image: u('1532372320572-cda25653a26d', 400), href: 'https://instagram.com/livanohome.il' },
  { id: 'ig8', image: u('1616486338812-3dadae4b4ace', 400), href: 'https://instagram.com/livanohome.il' },
];

export const shopByLook: ShopByLook[] = [
  {
    id: 'look1',
    title: { he: 'אוסף מוצרים', en: 'Shop the look' },
    image: u('1631679706909-1844bbd07221', 1600),
    hotspots: [
      { id: 'h1', xPct: 28, yPct: 70, productId: 'p3' },
      { id: 'h2', xPct: 62, yPct: 55, productId: 'p8' },
      { id: 'h3', xPct: 45, yPct: 40, productId: 'p6' },
    ],
  },
];

export const ugcPreviews: UgcPreview[] = [
  { id: 'ugc1', image: u('1524758631624-e2822e304c36', 500), author: 'shir_home', rating: 5 },
  { id: 'ugc2', image: u('1567538096630-e0c55bd6374c', 500), author: 'tal.interiors', rating: 5 },
  { id: 'ugc3', image: u('1616594039964-ae9021a400a0', 500), author: 'noa_living', rating: 5 },
  { id: 'ugc4', image: u('1586023492125-27b2c045efd7', 500), author: 'home.by.dana', rating: 4 },
];
