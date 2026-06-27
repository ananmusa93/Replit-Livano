/**
 * Registry of the editable content pages (the heterogeneous singletons in the
 * `pages` table: About, FAQ, Contact, the 5 legal pages, and the Blog index chrome).
 *
 * One entry per page → which content editor renders, the storefront route for the
 * preview link, whether a hero banner image applies, etc. Adding a new editable
 * static page is ONE entry here + (if its shape is new) one content-editor variant —
 * no new plumbing. The Home page (kind='home') is a separate, richer editor (next slice).
 *
 * The `content` jsonb keys each page must write are documented per kind in
 * lib/server/admin/pages.ts (they MUST match what lib/server/pages.ts reads).
 */

export type PageContentKind = 'about' | 'faq' | 'contact' | 'legal' | 'blogMeta';

export type PageGroup = 'Core' | 'Policies' | 'Blog';

export interface PageDef {
  /** `pages.slug` — also the top-level storefront route. Fixed (system pages). */
  slug: string;
  /** English admin label. */
  label: string;
  /** One-line description for the list. */
  description: string;
  /** Which content-tab editor to render. */
  contentKind: PageContentKind;
  /** Storefront route (he, unprefixed) for the preview link. */
  storefrontHref: string;
  /** Whether the page renders a hero banner image (About + legal + blog: yes; FAQ + Contact: band style). */
  hasBanner: boolean;
  /** Editorial rule: this page should always show a hero intro (FAQ). The storefront also guards an empty intro defensively. */
  introRequired?: boolean;
  /** List grouping. */
  group: PageGroup;
}

export const PAGE_DEFS: PageDef[] = [
  {
    slug: 'about',
    label: 'About',
    description: 'Our story, values, why-choose and the closing call-to-action.',
    contentKind: 'about',
    storefrontHref: '/about',
    hasBanner: true,
    group: 'Core',
  },
  {
    slug: 'faq',
    label: 'FAQ',
    description: 'Frequently asked questions, grouped into categories.',
    contentKind: 'faq',
    storefrontHref: '/faq',
    hasBanner: false,
    introRequired: true,
    group: 'Core',
  },
  {
    slug: 'contact',
    label: 'Contact',
    description: 'Contact intro, form subjects and business hours. (Phone/email come from site settings.)',
    contentKind: 'contact',
    storefrontHref: '/contact',
    hasBanner: false,
    group: 'Core',
  },
  {
    slug: 'returns',
    label: 'Return Policy',
    description: 'Return conditions, non-returnable items and the refund process.',
    contentKind: 'legal',
    storefrontHref: '/returns',
    hasBanner: true,
    group: 'Policies',
  },
  {
    slug: 'shipping',
    label: 'Service & Shipping',
    description: 'Delivery areas, timeframes, assembly and notes.',
    contentKind: 'legal',
    storefrontHref: '/shipping',
    hasBanner: true,
    group: 'Policies',
  },
  {
    slug: 'terms',
    label: 'Terms & Conditions',
    description: 'Site terms of use.',
    contentKind: 'legal',
    storefrontHref: '/terms',
    hasBanner: true,
    group: 'Policies',
  },
  {
    slug: 'privacy',
    label: 'Privacy Policy',
    description: 'How customer data is collected, used and protected.',
    contentKind: 'legal',
    storefrontHref: '/privacy',
    hasBanner: true,
    group: 'Policies',
  },
  {
    slug: 'warranty',
    label: 'Warranty',
    description: 'Warranty coverage, exclusions and how to claim.',
    contentKind: 'legal',
    storefrontHref: '/warranty',
    hasBanner: true,
    group: 'Policies',
  },
  {
    slug: 'blog',
    label: 'Blog index',
    description: 'The /blog landing hero, filter categories and newsletter block. (Posts are managed in Blog.)',
    contentKind: 'blogMeta',
    storefrontHref: '/blog',
    hasBanner: true,
    group: 'Blog',
  },
];

export const PAGE_GROUP_ORDER: PageGroup[] = ['Core', 'Policies', 'Blog'];

export function getPageDef(slug: string): PageDef | undefined {
  return PAGE_DEFS.find((d) => d.slug === slug);
}

export const PAGE_SLUGS = PAGE_DEFS.map((d) => d.slug);
