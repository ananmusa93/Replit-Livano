import type { LocalizedText } from '@/lib/utils';

/**
 * Site-wide configuration (config-driven, no hardcoding in components).
 * Editable here now; admin-managed later.
 */
export const siteConfig = {
  name: 'LIVANO HOME',
  // Israeli contact details (from the current site footer).
  email: 'support@livanohome.co.il',
  phone: '+972524463421',
  whatsapp: '972524463421', // digits only, for wa.me links
  location: { he: 'מבוסס בישראל', en: 'Based in Israel' } as LocalizedText,
  social: {
    instagram: 'https://instagram.com/livanohome.il',
    facebook: 'https://facebook.com/livanohome',
    tiktok: 'https://tiktok.com/@livanohome',
  },
  freeShippingThreshold: 506, // ₪ — moved out of code into config (was hardcoded on the old site)
  shippingFee: 49, // ₪ — flat delivery fee below the free-shipping threshold
};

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
