import type { Capability } from '@/lib/config/permissions';

/**
 * Admin navigation registry — the SINGLE source of truth for the admin's
 * information architecture (WordPress-style hierarchical sidebar).
 *
 * Everything is derived from this one list, so the surfaces can never drift:
 *   • the sidebar tree      → {@link navTreeForRole}       (sections + children)
 *   • the overview grid      → {@link overviewModulesForRole} (module cards)
 *
 * Authorization is by CAPABILITY (lib/config/permissions.ts), never the raw role.
 * A module that isn't built yet carries `soon: true` → it renders disabled ("Soon")
 * until its slice ships, at which point we flip the flag and point the href at the
 * real route. Adding a module is ONE entry here.
 *
 * Icons are string KEYS (this file is imported on the server) resolved to lucide
 * components on the client by components/admin/admin-icons.tsx.
 */

/** A leaf destination (a child of a section, or a standalone section). */
export type AdminModule = {
  /** Stable id (React key, icon fallback). */
  key: string;
  /** English label (the admin UI is English; content is multilingual). */
  label: string;
  href: string;
  /** Capability gate; `undefined` = visible to every signed-in staff member. */
  cap?: Capability;
  /** Not-yet-built → disabled in the nav, badged in the overview. */
  soon?: boolean;
  /** Icon key resolved on the client (admin-icons.tsx). */
  icon?: string;
  /** One-line description shown on the overview card. */
  description: string;
};

/** A top-level nav section. May own child modules (a group) or stand alone. */
export type AdminSection = AdminModule & {
  children?: AdminModule[];
};

/** The flat shape the mobile/legacy sidebar consumes. */
export type AdminNavEntry = { label: string; href: string; soon: boolean };

/** A flattened module card for the overview grid. */
export type OverviewModule = {
  key: string;
  label: string;
  href: string;
  description: string;
  soon: boolean;
  /** The owning section's label (a small tag on the card). */
  section: string;
};

/** Can-this-role predicate. Callers build it from `hasCapability(role, …)`. */
export type CapabilityCheck = (cap: Capability) => boolean;

/**
 * The registry, in display order. Mirrors the approved WordPress-style IA:
 * Dashboard · Pages · Catalog · Wishlist · Reviews · Media · Orders · Customers ·
 * SEO · Translations · Marketing · Analytics · Settings · System.
 */
export const ADMIN_SECTIONS: AdminSection[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    href: '/admin',
    icon: 'dashboard',
    description: 'Control center — recent activity, drafts and warnings.',
  },
  {
    key: 'pages',
    label: 'Pages',
    href: '/admin/website',
    cap: 'content.manage',
    icon: 'pages',
    description: 'Homepage, static pages, blog and landing pages.',
    children: [
      { key: 'all-pages', label: 'All Pages', href: '/admin/website/pages', cap: 'pages.manage', icon: 'file', description: 'About, FAQ, contact and policy pages.' },
      { key: 'landing', label: 'Landing Pages', href: '/admin/website/landing', cap: 'content.manage', icon: 'landing', description: 'Campaign and seasonal pages (Visual Builder).' },
      { key: 'homepage', label: 'Homepage builder', href: '/admin/website/homepage', cap: 'content.manage', icon: 'home', description: 'Hero, sections and merchandising blocks.' },
      { key: 'blog', label: 'Blog', href: '/admin/website/blog', cap: 'content.manage', icon: 'blog', description: 'Articles and editorial content.' },
    ],
  },
  {
    key: 'catalog',
    label: 'Catalog',
    href: '/admin/catalog',
    cap: 'catalog.view',
    icon: 'catalog',
    description: 'Products, categories, collections and the configurator.',
    children: [
      { key: 'products', label: 'Products', href: '/admin/catalog/products', cap: 'catalog.view', icon: 'product', description: 'Create and edit products, pricing and images.' },
      { key: 'categories', label: 'Categories', href: '/admin/catalog/categories', cap: 'catalog.view', icon: 'category', description: 'Organize the catalog into browsable categories.' },
      { key: 'collections', label: 'Collections', href: '/admin/catalog/collections', cap: 'catalog.view', icon: 'collection', description: 'Curated groupings and seasonal campaigns.' },
      { key: 'configurator', label: 'Configurator', href: '/admin/catalog/configurator', cap: 'catalog.view', icon: 'configurator', description: 'Fabric catalogs, size engines and add-ons.' },
    ],
  },
  {
    key: 'wishlist',
    label: 'Wishlist',
    href: '/admin/catalog/wishlist',
    cap: 'customers.view',
    icon: 'wishlist',
    description: 'Most-wishlisted products + who saved them.',
  },
  {
    key: 'reviews',
    label: 'Reviews',
    href: '/admin/catalog/reviews',
    cap: 'content.manage',
    icon: 'reviews',
    description: 'Moderate customer product reviews.',
  },
  {
    key: 'media',
    label: 'Media',
    href: '/admin/media',
    cap: 'media.manage',
    icon: 'media',
    description: 'Platform-wide image and file library.',
  },
  {
    key: 'orders',
    label: 'Orders',
    href: '/admin/orders',
    cap: 'orders.view',
    icon: 'orders',
    description: 'Order list, details and statuses.',
  },
  {
    key: 'customers',
    label: 'Customers',
    href: '/admin/customers',
    cap: 'customers.view',
    icon: 'customers',
    description: 'Customer records, history and leads.',
  },
  {
    key: 'seo',
    label: 'SEO',
    href: '/admin/seo',
    cap: 'seo.manage',
    soon: true,
    icon: 'seo',
    description: 'Metadata, Open Graph, sitemap and redirects.',
    children: [
      { key: 'seo-dashboard', label: 'SEO Dashboard', href: '/admin/seo', cap: 'seo.manage', soon: true, icon: 'seo', description: 'Site-wide SEO health and metadata.' },
      { key: 'redirects', label: 'Redirect Manager', href: '/admin/seo/redirects', cap: 'seo.manage', soon: true, icon: 'redirect', description: 'URL redirects and 404 monitoring.' },
    ],
  },
  {
    key: 'translations',
    label: 'Translations',
    href: '/admin/translations',
    cap: 'translations.manage',
    icon: 'translations',
    description: 'Hebrew / English content coverage.',
  },
  {
    key: 'marketing',
    label: 'Marketing',
    href: '/admin/marketing',
    cap: 'content.manage',
    soon: true,
    icon: 'marketing',
    description: 'Promotions, banners and campaigns.',
    children: [
      { key: 'promotions', label: 'Promotions', href: '/admin/marketing/promotions', cap: 'content.manage', soon: true, icon: 'marketing', description: 'Site-wide promotions and banners.' },
      { key: 'campaigns', label: 'Campaigns', href: '/admin/marketing/campaigns', cap: 'content.manage', soon: true, icon: 'campaign', description: 'Seasonal and email campaigns.' },
      { key: 'discounts', label: 'Discount Codes', href: '/admin/marketing/discounts', cap: 'content.manage', soon: true, icon: 'discount', description: 'Coupon and discount codes.' },
    ],
  },
  {
    key: 'analytics',
    label: 'Analytics',
    href: '/admin/analytics',
    soon: true,
    icon: 'analytics',
    description: 'Traffic, sales and conversion insights.',
  },
  {
    key: 'settings',
    label: 'Settings',
    href: '/admin/settings',
    cap: 'settings.manage',
    icon: 'settings',
    description: 'Store brand, contact, social, shipping and SEO defaults.',
    children: [
      { key: 'settings-general', label: 'General', href: '/admin/settings/general', cap: 'settings.manage', icon: 'settings', description: 'Store name and basics.' },
      { key: 'settings-branding', label: 'Branding', href: '/admin/settings/branding', cap: 'settings.manage', soon: true, icon: 'branding', description: 'Logo and brand assets.' },
      { key: 'settings-contact', label: 'Contact', href: '/admin/settings/contact', cap: 'settings.manage', icon: 'contact', description: 'Email, phone, WhatsApp and location.' },
      { key: 'settings-shipping', label: 'Shipping', href: '/admin/settings/shipping', cap: 'settings.manage', icon: 'shipping', description: 'Shipping fee and free-shipping threshold.' },
      { key: 'settings-checkout', label: 'Checkout', href: '/admin/settings/checkout', cap: 'settings.manage', soon: true, icon: 'checkout', description: 'Checkout and payment options.' },
      { key: 'settings-social', label: 'Social Media', href: '/admin/settings/social', cap: 'settings.manage', icon: 'social', description: 'Instagram, Facebook and TikTok links.' },
      { key: 'settings-seo', label: 'SEO Defaults', href: '/admin/settings/seo', cap: 'settings.manage', icon: 'seo', description: 'Site-wide search and social metadata.' },
    ],
  },
  {
    key: 'system',
    label: 'System',
    href: '/admin/system',
    cap: 'staff.manage',
    icon: 'system',
    description: 'Staff, roles and system health.',
    children: [
      { key: 'users', label: 'Users', href: '/admin/system', cap: 'staff.manage', icon: 'users', description: 'Staff accounts and access.' },
      { key: 'roles', label: 'Roles', href: '/admin/system/roles', cap: 'staff.manage', soon: true, icon: 'roles', description: 'Role definitions.' },
      { key: 'permissions', label: 'Permissions', href: '/admin/system/permissions', cap: 'staff.manage', soon: true, icon: 'permissions', description: 'Capability assignments.' },
      { key: 'activity', label: 'Activity Logs', href: '/admin/system/activity', cap: 'staff.manage', soon: true, icon: 'activity', description: 'Admin action history.' },
      { key: 'health', label: 'Health', href: '/admin/system/health', cap: 'staff.manage', soon: true, icon: 'health', description: 'System status and diagnostics.' },
    ],
  },
];

/** Visible to this role? (no cap = visible to all staff). */
function visible(can: CapabilityCheck, item: { cap?: Capability }): boolean {
  return !item.cap || can(item.cap);
}

/**
 * The full sidebar TREE for a role, in registry order — sections with their
 * (capability-filtered) children. This is what the WordPress-style sidebar renders.
 */
export function navTreeForRole(can: CapabilityCheck): AdminSection[] {
  return ADMIN_SECTIONS.filter((s) => visible(can, s)).map((s) => ({
    ...s,
    children: s.children?.filter((c) => visible(can, c)),
  }));
}

/**
 * Flat top-level entries for a role (legacy/mobile-simple consumers).
 */
export function navForRole(can: CapabilityCheck): AdminNavEntry[] {
  return ADMIN_SECTIONS.filter((s) => visible(can, s)).map((s) => ({
    label: s.label,
    href: s.href,
    soon: !!s.soon,
  }));
}

/**
 * Flat, ordered module cards for the overview grid. Descends into a section's
 * children when present, otherwise the section itself is the card. Dashboard is
 * excluded (it IS the overview page). A hidden parent hides its children.
 */
export function overviewModulesForRole(can: CapabilityCheck): OverviewModule[] {
  const out: OverviewModule[] = [];
  for (const s of ADMIN_SECTIONS) {
    if (s.key === 'dashboard') continue;
    if (!visible(can, s)) continue;
    if (s.children?.length) {
      for (const c of s.children) {
        if (visible(can, c)) {
          out.push({ key: c.key, label: c.label, href: c.href, description: c.description, soon: !!c.soon, section: s.label });
        }
      }
    } else {
      out.push({ key: s.key, label: s.label, href: s.href, description: s.description, soon: !!s.soon, section: s.label });
    }
  }
  return out;
}
