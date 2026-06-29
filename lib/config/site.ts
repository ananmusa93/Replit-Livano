import type { LocalizedText } from '@/lib/utils';

/**
 * Site-wide settings (brand, contact, social, commerce). Now ADMIN-MANAGED:
 * the values below are the DEFAULTS; the Settings module (migration 0015 +
 * lib/server/settings.ts) stores overrides and merges them over these.
 *
 * Read the EFFECTIVE settings via:
 *   • server components → `getSiteSettings()` (lib/server/settings.ts)
 *   • client components → `useSiteSettings()` (components/providers/settings-provider)
 *
 * `mainNav` / `footerNav` below are navigation STRUCTURE, not settings — they stay
 * config-driven here for now.
 */
export interface SiteSeoSettings {
  metaTitle: LocalizedText; // default / home page title
  titleSuffix: string; // brand suffix in the title template ("%s | <suffix>")
  metaDescription: LocalizedText; // default meta description
  ogImage: string; // default social share image (storage path)
  googleSiteVerification: string; // Search Console verification token
}

export interface SiteSettings {
  name: string;
  email: string;
  phone: string;
  whatsapp: string; // digits only, for wa.me links
  location: LocalizedText;
  social: { instagram: string; facebook: string; tiktok: string };
  freeShippingThreshold: number; // ₪ — order subtotal for free shipping
  shippingFee: number; // ₪ — flat delivery fee below the threshold
  seo: SiteSeoSettings; // site-wide SEO defaults (root metadata)
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  name: 'LIVANO HOME',
  // Israeli contact details (from the current site footer).
  email: 'support@livanohome.co.il',
  phone: '+972524463421',
  whatsapp: '972524463421',
  location: { he: 'מבוסס בישראל', en: 'Based in Israel' },
  social: {
    instagram: 'https://instagram.com/livanohome.il',
    facebook: 'https://facebook.com/livanohome',
    tiktok: 'https://tiktok.com/@livanohome',
  },
  freeShippingThreshold: 506,
  shippingFee: 49,
  seo: {
    metaTitle: {
      he: 'LIVANO HOME — ריהוט יוקרתי בהתאמה אישית',
      en: 'LIVANO HOME — Custom Luxury Furniture',
    },
    titleSuffix: 'LIVANO HOME',
    metaDescription: {
      he: 'ריהוט מודרני ואיכותי בהתאמה אישית לבית שלכם — ספות, מיטות, שולחנות ועוד. עיצוב פרימיום, ייצור בעבודת יד ומשלוח בכל הארץ.',
      en: 'Modern, high-quality custom furniture for your home — sofas, beds, tables and more. Premium design, handcrafted, delivered across Israel.',
    },
    ogImage: '',
    googleSiteVerification: '',
  },
};

/**
 * @deprecated Static defaults only — does NOT reflect admin-saved settings. Use
 * `getSiteSettings()` (server) or `useSiteSettings()` (client). Kept as an alias so
 * any not-yet-migrated import still resolves to the defaults instead of breaking.
 */
export const siteConfig = DEFAULT_SITE_SETTINGS;

/** Primary navigation (bilingual). hrefs are locale-relative (next-intl Link). */
export const mainNav: { label: LocalizedText; href: string }[] = [
  { label: { he: 'בַּיִת', en: 'Home' }, href: '/' },
  { label: { he: 'לקנות', en: 'Shop' }, href: '/shop' },
  { label: { he: 'חדרים', en: 'Rooms' }, href: '/rooms' },
  { label: { he: 'אודותינו', en: 'About' }, href: '/about' },
  { label: { he: 'צור קשר', en: 'Contact' }, href: '/contact' },
  { label: { he: 'עקוב אחר ההזמנה', en: 'Track order' }, href: '/track' },
];

/** Footer link columns (bilingual). */
export const footerNav = {
  quick: {
    title: { he: 'קישורים מהירים', en: 'Quick links' } as LocalizedText,
    links: [
      { label: { he: 'בַּיִת', en: 'Home' }, href: '/' },
      { label: { he: 'אודותינו', en: 'About' }, href: '/about' },
      { label: { he: 'לקנות', en: 'Shop' }, href: '/shop' },
      { label: { he: 'בלוג', en: 'Blog' }, href: '/blog' },
      { label: { he: 'צור קשר', en: 'Contact' }, href: '/contact' },
    ],
  },
  service: {
    title: { he: 'שירות לקוחות', en: 'Customer service' } as LocalizedText,
    links: [
      { label: { he: "שאלות נפוצות (FAQ's)", en: 'FAQ' }, href: '/faq' },
      { label: { he: 'שירות ומשלוח', en: 'Shipping' }, href: '/shipping' },
      { label: { he: 'אחריות', en: 'Warranty' }, href: '/warranty' },
      { label: { he: 'מדיניות החזרים', en: 'Returns' }, href: '/returns' },
      { label: { he: 'מדיניות פרטיות', en: 'Privacy' }, href: '/privacy' },
      { label: { he: 'תקנון ותנאי שימוש', en: 'Terms' }, href: '/terms' },
    ],
  },
};
