import type { LocalizedText } from '@/lib/utils';

/**
 * Secondary-page content (CMS-ready). All copy is bilingual and lives here so a
 * future admin panel edits the same shapes. Components render via pick().
 * Seed-driven now; a Supabase-backed loader can replace lib/server/pages.ts later.
 */

const u = (id: string, w = 1600) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export interface PageSEO {
  title: LocalizedText;
  description: LocalizedText;
  ogImage?: string;
}
export interface PageHeroData {
  title: LocalizedText;
  intro?: LocalizedText;
  image?: string;
}
export interface FeatureCard {
  icon: string; // mapped to a lucide icon in components/pages/feature-grid
  title: LocalizedText;
  text: LocalizedText;
}
export interface ContentSection {
  heading?: LocalizedText;
  body?: LocalizedText[];
  bullets?: LocalizedText[];
}
export interface CtaData {
  heading: LocalizedText;
  text?: LocalizedText;
  buttons: { label: LocalizedText; href: string; variant?: 'primary' | 'outline' }[];
}

/* ── About ─────────────────────────────────────────────────────────── */
export interface AboutData {
  seo: PageSEO;
  hero: PageHeroData;
  story: { heading: LocalizedText; body: LocalizedText[]; image?: string };
  values: { heading: LocalizedText; cards: FeatureCard[] };
  whyChoose: { heading: LocalizedText; cards: FeatureCard[] };
  cta: CtaData;
}

export const aboutData: AboutData = {
  seo: {
    title: { he: 'אודות ליבانו הום', en: 'About Livano Home' },
    description: {
      he: 'הסיפור, הערכים והחזון של ליבאנו הום — ריהוט יוקרתי בהתאמה אישית, בעבודת יד בישראל.',
      en: 'The story, values and vision of Livano Home — custom luxury furniture, handcrafted in Israel.',
    },
  },
  hero: {
    title: { he: 'הסיפור שלנו', en: 'Our Story' },
    intro: {
      he: 'אנחנו מאמינים שכל בית ראוי לריהוט שנבנה במיוחד עבורו — באיכות, בעיצוב ובאהבה.',
      en: 'We believe every home deserves furniture built just for it — in quality, design and care.',
    },
    image: u('1616594039964-ae9021a400a0'),
  },
  story: {
    heading: { he: 'מי אנחנו', en: 'Who we are' },
    body: [
      {
        he: 'ליבאנו הום נולדה מתוך אהבה לעיצוב נקי, חומרים אמיתיים ועבודת יד מדויקת. התחלנו כסדנה קטנה, והיום אנחנו מלווים אלפי בתים ברחבי הארץ עם ריהוט שמותאם בדיוק לחלל, לסגנון ולצרכים של כל לקוח.',
        en: 'Livano Home was born from a love of clean design, honest materials and precise craftsmanship. We started as a small workshop, and today we furnish thousands of homes across the country with pieces tailored exactly to each space, style and need.',
      },
      {
        he: 'כל פריט נבנה לפי הזמנה — אתם בוחרים את המידה, הבד, הצבע והתוספות, ואנחנו מייצרים עבורכם רהיט שנשאר איתכם לשנים.',
        en: 'Every piece is made to order — you choose the size, fabric, color and add-ons, and we craft a piece that stays with you for years.',
      },
    ],
    image: u('1567538096630-e0c55bd6374c'),
  },
  values: {
    heading: { he: 'הערכים שלנו', en: 'Our Values' },
    cards: [
      { icon: 'gem', title: { he: 'איכות', en: 'Quality' }, text: { he: 'חומרים פרימיום ובקרת איכות בכל שלב.', en: 'Premium materials and quality control at every step.' } },
      { icon: 'hammer', title: { he: 'עבודת יד', en: 'Craftsmanship' }, text: { he: 'ייצור מדויק בעבודת יד על ידי בעלי מקצוע.', en: 'Precise, handcrafted production by skilled makers.' } },
      { icon: 'heart', title: { he: 'חוויית לקוח', en: 'Customer Experience' }, text: { he: 'ליווי אישי מהבחירה ועד ההרכבה בבית.', en: 'Personal guidance from selection to in-home assembly.' } },
      { icon: 'palette', title: { he: 'פילוסופיית עיצוב', en: 'Design Philosophy' }, text: { he: 'עיצוב על-זמני, נקי ופונקציונלי.', en: 'Timeless, clean and functional design.' } },
    ],
  },
  whyChoose: {
    heading: { he: 'למה לבחור בליבאנו', en: 'Why Choose Livano' },
    cards: [
      { icon: 'sparkles', title: { he: 'חומרים פרימיום', en: 'Premium Materials' }, text: { he: 'בדים, עץ וקצף באיכות גבוהה שמחזיקים שנים.', en: 'High-quality fabrics, wood and foam that last for years.' } },
      { icon: 'ruler', title: { he: 'ריהוט בהתאמה אישית', en: 'Custom Furniture' }, text: { he: 'מידות, צבעים ותוספות לפי החלל שלכם.', en: 'Sizes, colors and add-ons tailored to your space.' } },
      { icon: 'headphones', title: { he: 'שירות מקצועי', en: 'Professional Service' }, text: { he: 'צוות שמלווה אתכם בכל שלב של ההזמנה.', en: 'A team that supports you through every step.' } },
      { icon: 'truck', title: { he: 'תמיכת משלוח', en: 'Delivery Support' }, text: { he: 'משלוח והרכבה בבית הלקוח בכל הארץ.', en: 'In-home delivery and assembly across the country.' } },
    ],
  },
  cta: {
    heading: { he: 'מוכנים לעצב את הבית?', en: 'Ready to design your home?' },
    text: { he: 'גלו את הקולקציה או דברו איתנו — נשמח לעזור.', en: 'Explore the collection or talk to us — we’re happy to help.' },
    buttons: [
      { label: { he: 'לקנייה', en: 'Shop Collection' }, href: '/shop', variant: 'primary' },
      { label: { he: 'צרו קשר', en: 'Contact Us' }, href: '/contact', variant: 'outline' },
    ],
  },
};

/* ── FAQ ───────────────────────────────────────────────────────────── */
export interface FaqItem { q: LocalizedText; a: LocalizedText }
export interface FaqCategory { id: string; name: LocalizedText; items: FaqItem[] }
export interface FaqData { seo: PageSEO; hero: PageHeroData; categories: FaqCategory[] }

export const faqData: FaqData = {
  seo: {
    title: { he: 'שאלות נפוצות', en: 'FAQ' },
    description: { he: 'תשובות לשאלות הנפוצות על הזמנות, משלוח, תשלום, ריהוט בהתאמה אישית, החזרות ואחריות.', en: 'Answers to common questions about orders, delivery, payments, custom furniture, returns and warranty.' },
  },
  hero: {
    title: { he: 'שאלות נפוצות', en: 'Frequently Asked Questions' },
    intro: { he: 'כל מה שצריך לדעת לפני ואחרי ההזמנה. לא מצאתם תשובה? דברו איתנו.', en: 'Everything you need before and after ordering. Can’t find an answer? Get in touch.' },
  },
  categories: [
    {
      id: 'orders', name: { he: 'הזמנות', en: 'Orders' },
      items: [
        { q: { he: 'איך מבצעים הזמנה?', en: 'How do I place an order?' }, a: { he: 'בוחרים מוצר, מתאימים מידה, בד וצבע, ולוחצים על הוספה לסל. צוות השירות יחזור אליכם לאישור הפרטים.', en: 'Choose a product, configure size, fabric and color, and add it to cart. Our team will contact you to confirm the details.' } },
        { q: { he: 'האם אפשר לשנות הזמנה לאחר ביצועה?', en: 'Can I change an order after placing it?' }, a: { he: 'כן, כל עוד ההזמנה טרם נכנסה לייצור. צרו קשר בהקדם ונעזור.', en: 'Yes, as long as production hasn’t started. Contact us as soon as possible and we’ll help.' } },
      ],
    },
    {
      id: 'delivery', name: { he: 'משלוח', en: 'Delivery' },
      items: [
        { q: { he: 'כמה זמן לוקח המשלוח?', en: 'How long does delivery take?' }, a: { he: 'זמן הייצור הוא 7–14 ימי עסקים, ולאחריו מתואם מועד משלוח והרכבה.', en: 'Production takes 7–14 business days, after which a delivery and assembly slot is scheduled.' } },
        { q: { he: 'האם ההרכבה כלולה?', en: 'Is assembly included?' }, a: { he: 'כן, המשלוח כולל הרכבה מלאה בבית הלקוח על ידי צוות מקצועי.', en: 'Yes, delivery includes full in-home assembly by a professional team.' } },
      ],
    },
    {
      id: 'payments', name: { he: 'תשלומים', en: 'Payments' },
      items: [
        { q: { he: 'אילו אמצעי תשלום אתם מקבלים?', en: 'Which payment methods do you accept?' }, a: { he: 'כרטיסי אשראי ותשלום מאובטח. ניתן לפרוס לתשלומים — פנו אלינו לפרטים.', en: 'Credit cards and secure payment. Installments are available — contact us for details.' } },
      ],
    },
    {
      id: 'custom', name: { he: 'ריהוט בהתאמה אישית', en: 'Custom Furniture' },
      items: [
        { q: { he: 'אפשר להזמין במידות מיוחדות?', en: 'Can I order custom sizes?' }, a: { he: 'בהחלט. בעמוד המוצר בחרו “אחר” והזינו מידות, ואנחנו נחזור אליכם עם הצעת מחיר.', en: 'Absolutely. On the product page choose “Other” and enter dimensions, and we’ll get back to you with a quote.' } },
      ],
    },
    {
      id: 'returns', name: { he: 'החזרות', en: 'Returns' },
      items: [
        { q: { he: 'מה מדיניות ההחזרות?', en: 'What is the return policy?' }, a: { he: 'ניתן להחזיר פריטים סטנדרטיים בתוך 14 יום במצב חדש. פריטים בהתאמה אישית אינם ניתנים להחזרה. פרטים בעמוד מדיניות ההחזרות.', en: 'Standard items can be returned within 14 days in new condition. Custom items are non-returnable. See the Return Policy page for details.' } },
      ],
    },
    {
      id: 'warranty', name: { he: 'אחריות', en: 'Warranty' },
      items: [
        { q: { he: 'מה כוללת האחריות?', en: 'What does the warranty cover?' }, a: { he: 'אחריות יצרן לשנתיים על המסגרת והתפרים. בלאי טבעי ונזק משימוש לא נכון אינם מכוסים.', en: 'A 2-year manufacturer warranty on the frame and stitching. Natural wear and misuse are not covered.' } },
      ],
    },
  ],
};

/* ── Contact ───────────────────────────────────────────────────────── */
export interface ContactData {
  seo: PageSEO;
  hero: PageHeroData;
  subjects: LocalizedText[];
  hours: { day: LocalizedText; time: LocalizedText }[];
  mapEmbedSrc?: string;
}

export const contactData: ContactData = {
  seo: {
    title: { he: 'צור קשר', en: 'Contact Us' },
    description: { he: 'דברו עם צוות ליבאנו הום — טלפון, אימייל, וואטסאפ ושעות פעילות.', en: 'Talk to the Livano Home team — phone, email, WhatsApp and business hours.' },
  },
  hero: {
    title: { he: 'צור קשר', en: 'Contact Us' },
    intro: { he: 'יש לכם שאלה או בקשה מיוחדת? נשמח לעזור. מלאו את הטופס או פנו אלינו ישירות.', en: 'Have a question or a special request? We’re happy to help. Fill in the form or reach us directly.' },
  },
  subjects: [
    { he: 'שאלה כללית', en: 'General question' },
    { he: 'הזמנה קיימת', en: 'Existing order' },
    { he: 'הזמנה בהתאמה אישית', en: 'Custom order' },
    { he: 'שירות ותמיכה', en: 'Service & support' },
  ],
  hours: [
    { day: { he: 'ראשון – חמישי', en: 'Sun – Thu' }, time: { he: '09:00 – 18:00', en: '9:00 AM – 6:00 PM' } },
    { day: { he: 'שישי', en: 'Fri' }, time: { he: '09:00 – 13:00', en: '9:00 AM – 1:00 PM' } },
    { day: { he: 'שבת', en: 'Sat' }, time: { he: 'סגור', en: 'Closed' } },
  ],
};

/* ── Blog ──────────────────────────────────────────────────────────── */
export interface BlogCategory { id: string; name: LocalizedText }
export interface BlogArticleBody {
  slug: string;
  category: LocalizedText;
  readMinutes: number;
  body: LocalizedText[];
}
export const blogMeta: { seo: PageSEO; hero: PageHeroData; categories: BlogCategory[]; newsletter: { heading: LocalizedText; text: LocalizedText } } = {
  seo: {
    title: { he: 'הבלוג', en: 'Blog' },
    description: { he: 'עיצוב פנים, מדריכי קנייה, תחזוקת ריהוט וטרנדים — מהבלוג של ליבאנו הום.', en: 'Interior design, buying guides, furniture care and trends — from the Livano Home blog.' },
  },
  hero: {
    title: { he: 'הבלוג', en: 'The Blog' },
    intro: { he: 'השראה, מדריכים וטיפים לעיצוב הבית שלכם.', en: 'Inspiration, guides and tips for designing your home.' },
    image: u('1567538096630-e0c55bd6374c'),
  },
  categories: [
    { id: 'interior-design', name: { he: 'עיצוב פנים', en: 'Interior Design' } },
    { id: 'buying-guides', name: { he: 'מדריכי קנייה', en: 'Buying Guides' } },
    { id: 'furniture-care', name: { he: 'תחזוקת ריהוט', en: 'Furniture Care' } },
    { id: 'trends', name: { he: 'טרנדים', en: 'Trends' } },
  ],
  newsletter: {
    heading: { he: 'הצטרפו לרשימת התפוצה', en: 'Join our newsletter' },
    text: { he: 'קבלו השראה, מדריכים ומבצעים ישירות למייל.', en: 'Get inspiration, guides and offers straight to your inbox.' },
  },
};

/** Full article bodies, keyed by the blog post slug (from lib/data/seed). */
export const blogArticles: Record<string, BlogArticleBody> = {
  'style-tv-unit': {
    slug: 'style-tv-unit',
    category: { he: 'עיצוב פנים', en: 'Interior Design' },
    readMinutes: 4,
    body: [
      { he: 'יחידת הטלוויזיה היא לב הסלון — הנה כמה דרכים פשוטות לעצב אותה כך שתשדרג את כל החלל.', en: 'The TV unit is the heart of the living room — here are a few simple ways to style it so it elevates the whole space.' },
      { he: 'שלבו תאורה עקיפה, שמרו על משטח נקי וסדרו אביזרים בקבוצות של שלושה לאיזון ויזואלי.', en: 'Add indirect lighting, keep the surface clean, and arrange accessories in groups of three for visual balance.' },
    ],
  },
  'cozy-modern-decor': {
    slug: 'cozy-modern-decor',
    category: { he: 'טרנדים', en: 'Trends' },
    readMinutes: 5,
    body: [
      { he: 'מראה חמים ומודרני נוצר משילוב של חומרים טבעיים, גוונים רכים וטקסטורות מעניינות.', en: 'A cozy, modern look comes from combining natural materials, soft tones and interesting textures.' },
      { he: 'בחרו בד אחד דומיננטי, הוסיפו עץ חם, וסיימו עם שטיח רך שמגדיר את האזור.', en: 'Pick one dominant fabric, add warm wood, and finish with a soft rug that defines the area.' },
    ],
  },
  'small-bedroom-ideas': {
    slug: 'small-bedroom-ideas',
    category: { he: 'מדריכי קנייה', en: 'Buying Guides' },
    readMinutes: 4,
    body: [
      { he: 'חדר שינה קטן יכול להרגיש מרווח עם הבחירות הנכונות: מיטה עם אחסון, גוונים בהירים וקווים נקיים.', en: 'A small bedroom can feel spacious with the right choices: a storage bed, light tones and clean lines.' },
      { he: 'נצלו את הגובה עם מדפים, והעדיפו רהיטים בהתאמה אישית שמנצלים כל סנטימטר.', en: 'Use vertical height with shelving, and prefer custom furniture that uses every centimeter.' },
    ],
  },
};

/* ── Legal / info pages (Return, Shipping, Terms, Privacy, Warranty) ── */
export interface LegalPageData {
  slug: string;
  seo: PageSEO;
  hero: PageHeroData;
  sections: ContentSection[];
  updated?: string; // ISO date (Terms / Privacy)
  support?: CtaData;
}

const supportCta: CtaData = {
  heading: { he: 'צריכים עזרה?', en: 'Need help?' },
  text: { he: 'צוות השירות שלנו כאן בשבילכם.', en: 'Our support team is here for you.' },
  buttons: [{ label: { he: 'צרו קשר', en: 'Contact Support' }, href: '/contact', variant: 'primary' }],
};

export const legalPages: Record<string, LegalPageData> = {
  returns: {
    slug: 'returns',
    seo: { title: { he: 'מדיניות החזרים', en: 'Return Policy' }, description: { he: 'תנאי החזרה, פריטים שאינם ניתנים להחזרה ותהליך ההחזר בליבאנו הום.', en: 'Return conditions, non-returnable items and the refund process at Livano Home.' } },
    hero: { title: { he: 'מדיניות החזרים', en: 'Return Policy' }, intro: { he: 'אנחנו רוצים שתהיו מרוצים מההזמנה. כך עובדות ההחזרות.', en: 'We want you to love your order. Here’s how returns work.' } },
    sections: [
      { heading: { he: 'תנאי החזרה', en: 'Return Conditions' }, body: [{ he: 'ניתן להחזיר פריטים סטנדרטיים בתוך 14 יום מקבלת ההזמנה, במצב חדש ובאריזה המקורית.', en: 'Standard items may be returned within 14 days of delivery, in new condition and original packaging.' }] },
      { heading: { he: 'פריטים שאינם ניתנים להחזרה', en: 'Non-Returnable Items' }, bullets: [{ he: 'פריטים בהתאמה אישית (מידה/בד/צבע מיוחדים)', en: 'Custom items (special size/fabric/color)' }, { he: 'פריטים שנעשה בהם שימוש או שניזוקו', en: 'Used or damaged items' }] },
      { heading: { he: 'תהליך ההחזר', en: 'Refund Process' }, body: [{ he: 'לאחר קבלת הפריט ובדיקתו, הזיכוי יבוצע לאמצעי התשלום המקורי תוך 14 ימי עסקים.', en: 'After we receive and inspect the item, the refund is issued to the original payment method within 14 business days.' }] },
    ],
    support: supportCta,
  },
  shipping: {
    slug: 'shipping',
    seo: { title: { he: 'שירות ומשלוח', en: 'Service & Shipping' }, description: { he: 'אזורי משלוח, זמני אספקה, שירותי הרכבה והערות חשובות.', en: 'Delivery areas, timeframes, assembly services and important notes.' } },
    hero: { title: { he: 'שירות ומשלוח', en: 'Service & Shipping' }, intro: { he: 'כל מה שצריך לדעת על המשלוח וההרכבה.', en: 'Everything you need to know about delivery and assembly.' } },
    sections: [
      { heading: { he: 'אזורי משלוח', en: 'Delivery Areas' }, body: [{ he: 'אנחנו מספקים בכל רחבי הארץ. לאזורים מרוחקים ייתכן תיאום נוסף.', en: 'We deliver across the country. Remote areas may require extra coordination.' }] },
      { heading: { he: 'זמני אספקה', en: 'Delivery Timeframes' }, body: [{ he: 'זמן ייצור 7–14 ימי עסקים, ולאחריו תיאום מועד משלוח.', en: 'Production takes 7–14 business days, followed by delivery scheduling.' }] },
      { heading: { he: 'שירותי הרכבה', en: 'Assembly Services' }, body: [{ he: 'המשלוח כולל הרכבה מלאה בבית הלקוח על ידי צוות מקצועי.', en: 'Delivery includes full in-home assembly by a professional team.' }] },
      { heading: { he: 'הערות חשובות', en: 'Important Notes' }, bullets: [{ he: 'יש לוודא גישה ומעבר חופשי לרהיט.', en: 'Please ensure clear access and passage for the furniture.' }, { he: 'מומלץ לבדוק מידות דלתות ומעלית מראש.', en: 'We recommend checking door and elevator dimensions in advance.' }] },
    ],
    support: supportCta,
  },
  terms: {
    slug: 'terms',
    seo: { title: { he: 'תקנון ותנאי שימוש', en: 'Terms & Conditions' }, description: { he: 'תנאי השימוש באתר ליבאנו הום.', en: 'The terms of use for the Livano Home website.' } },
    hero: { title: { he: 'תקנון ותנאי שימוש', en: 'Terms & Conditions' } },
    updated: '2026-06-01',
    sections: [
      { heading: { he: 'כללי', en: 'General' }, body: [{ he: 'השימוש באתר כפוף לתנאים אלה. הגלישה והשימוש מהווים הסכמה לתנאים.', en: 'Use of the site is subject to these terms. Browsing and use constitute acceptance of the terms.' }] },
      { heading: { he: 'הזמנות ומחירים', en: 'Orders & Pricing' }, body: [{ he: 'המחירים והזמינות עשויים להשתנות. הזמנה נחשבת סופית רק לאחר אישור צוות השירות.', en: 'Prices and availability may change. An order is final only after confirmation by our team.' }] },
      { heading: { he: 'קניין רוחני', en: 'Intellectual Property' }, body: [{ he: 'כל התכנים, התמונות והעיצובים באתר הם רכוש ליבאנו הום.', en: 'All content, images and designs on the site are the property of Livano Home.' }] },
    ],
  },
  privacy: {
    slug: 'privacy',
    seo: { title: { he: 'מדיניות פרטיות', en: 'Privacy Policy' }, description: { he: 'כיצד אנו אוספים, משתמשים ומגנים על המידע שלכם.', en: 'How we collect, use and protect your information.' } },
    hero: { title: { he: 'מדיניות פרטיות', en: 'Privacy Policy' } },
    updated: '2026-06-01',
    sections: [
      { heading: { he: 'איסוף מידע', en: 'Data Collection' }, body: [{ he: 'אנו אוספים מידע שאתם מספקים (כגון שם, טלפון ואימייל) ומידע שימוש בסיסי.', en: 'We collect information you provide (such as name, phone and email) and basic usage data.' }] },
      { heading: { he: 'שימוש במידע', en: 'Data Usage' }, body: [{ he: 'המידע משמש לעיבוד הזמנות, שירות לקוחות ושיפור החוויה.', en: 'Information is used to process orders, provide customer service and improve the experience.' }] },
      { heading: { he: 'עוגיות', en: 'Cookies' }, body: [{ he: 'האתר משתמש בעוגיות חיוניות לתפקוד ולשיפור הביצועים.', en: 'The site uses essential cookies for functionality and performance.' }] },
      { heading: { he: 'שירותי צד שלישי', en: 'Third-Party Services' }, body: [{ he: 'אנו עשויים להשתמש בספקי שירות מהימנים לעיבוד תשלומים ואנליטיקה.', en: 'We may use trusted providers for payment processing and analytics.' }] },
      { heading: { he: 'זכויות הלקוח', en: 'Customer Rights' }, body: [{ he: 'באפשרותכם לבקש עיון, תיקון או מחיקה של המידע שלכם בכל עת.', en: 'You may request to access, correct or delete your information at any time.' }] },
    ],
    support: { heading: { he: 'יצירת קשר בנושא פרטיות', en: 'Privacy contact' }, text: { he: 'לשאלות בנושא פרטיות, פנו אלינו.', en: 'For privacy questions, contact us.' }, buttons: [{ label: { he: 'צרו קשר', en: 'Contact Us' }, href: '/contact', variant: 'outline' }] },
  },
  warranty: {
    slug: 'warranty',
    seo: { title: { he: 'אחריות', en: 'Warranty' }, description: { he: 'פרטי האחריות של ליבאנו הום על מוצרי הריהוט.', en: 'Livano Home’s warranty details for furniture products.' } },
    hero: { title: { he: 'אחריות', en: 'Warranty' }, intro: { he: 'אנחנו עומדים מאחורי כל פריט שאנו מייצרים.', en: 'We stand behind every piece we make.' } },
    sections: [
      { heading: { he: 'כיסוי האחריות', en: 'Warranty Coverage' }, body: [{ he: 'אחריות יצרן לשנתיים על המסגרת והתפרים מתאריך האספקה.', en: 'A 2-year manufacturer warranty on the frame and stitching from the delivery date.' }] },
      { heading: { he: 'מה אינו מכוסה', en: 'What’s Not Covered' }, bullets: [{ he: 'בלאי טבעי ושינויי גוון לאורך זמן', en: 'Natural wear and color changes over time' }, { he: 'נזק כתוצאה משימוש לא נכון', en: 'Damage from misuse' }] },
      { heading: { he: 'איך מממשים אחריות', en: 'How to Claim' }, body: [{ he: 'פנו לצוות השירות עם מספר ההזמנה ותיאור התקלה, ונטפל בכך במהירות.', en: 'Contact our team with your order number and a description, and we’ll handle it quickly.' }] },
    ],
    support: supportCta,
  },
};
