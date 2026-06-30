import type { Capability } from '@/lib/config/permissions';

/**
 * Admin navigation registry — the SINGLE source of truth for the admin's
 * information architecture (phase1.md "Navigation" + "Dashboard" sections).
 *
 * Both surfaces are derived from this one list, so they can never drift:
 *   • the sidebar          → {@link navForRole}            (top-level sections)
 *   • the overview grid     → {@link overviewModulesForRole} (module cards)
 *
 * Authorization is by CAPABILITY (lib/config/permissions.ts), never the raw role.
 * A module that isn't built yet carries `soon: true` → it renders as a disabled
 * "Soon" entry (no navigation) until its slice ships, at which point we flip the
 * flag and (for children) point the href at the real route. Adding a module is
 * ONE entry here — no layout or overview change.
 */

/** A leaf destination (a child of a section, or a standalone section). */
export type AdminModule = {
  /** Stable id (icon map key, React key). */
  key: string;
  /** English label (the admin UI is English; content is multilingual). */
  label: string;
  href: string;
  /** Capability gate; `undefined` = visible to every signed-in staff member. */
  cap?: Capability;
  /** Not-yet-built → disabled in the nav, badged in the overview. */
  soon?: boolean;
  /** One-line description shown on the overview card. */
  description: string;
};

/** A top-level nav section. May own child modules (a group) or stand alone. */
export type AdminSection = AdminModule & {
  children?: AdminModule[];
};

/** The flat shape the AdminShell sidebar consumes (structurally compatible). */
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
 * The registry, in display order. Mirrors phase1.md's navigation:
 * Dashboard · Website · Catalog · Media · SEO · Translations · Marketing ·
 * Orders · Customers · Analytics · Settings · System.
 *
 * Currently LIVE: Dashboard (/admin) and Catalog (/admin/catalog + Products).
 * Everything else is `soon` until its slice ships.
 */
export const ADMIN_SECTIONS: AdminSection[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    href: '/admin',
    description: 'Control center — recent activity, drafts and warnings.',
  },
  {
    key: 'website',
    label: 'Website',
    href: '/admin/website',
    cap: 'content.manage',
    description: 'Homepage, pages and blog content.',
    children: [
      {
        key: 'homepage',
        label: 'Homepage',
        href: '/admin/website/homepage',
        cap: 'content.manage',
        description: 'Hero, sections and merchandising blocks.',
      },
      {
        key: 'pages',
        label: 'Pages',
        href: '/admin/website/pages',
        cap: 'pages.manage',
        description: 'About, FAQ, contact and policy pages.',
      },
      {
        key: 'blog',
        label: 'Blog',
        href: '/admin/website/blog',
        cap: 'content.manage',
        description: 'Articles and editorial content.',
      },
      {
        key: 'landing',
        label: 'Landing pages',
        href: '/admin/website/landing',
        cap: 'content.manage',
        description: 'Campaign and seasonal pages built with the Visual Builder.',
      },
    ],
  },
  {
    key: 'catalog',
    label: 'Catalog',
    href: '/admin/catalog',
    cap: 'catalog.view',
    description: 'Products, categories, collections and the configurator.',
    children: [
      {
        key: 'products',
        label: 'Products',
        href: '/admin/catalog/products',
        cap: 'catalog.view',
        description: 'Create and edit products, pricing and images.',
      },
      {
        key: 'categories',
        label: 'Categories',
        href: '/admin/catalog/categories',
        cap: 'catalog.view',
        description: 'Organize the catalog into browsable categories.',
      },
      {
        key: 'collections',
        label: 'Collections',
        href: '/admin/catalog/collections',
        cap: 'catalog.view',
        description: 'Curated groupings and seasonal campaigns.',
      },
      {
        key: 'configurator',
        label: 'Configurator',
        href: '/admin/catalog/configurator',
        cap: 'catalog.view',
        description: 'Fabric catalogs, size engines and add-ons.',
      },
      {
        key: 'reviews',
        label: 'Reviews',
        href: '/admin/catalog/reviews',
        cap: 'content.manage',
        description: 'Moderate customer product reviews.',
      },
      {
        key: 'wishlist',
        label: 'Wishlist',
        href: '/admin/catalog/wishlist',
        cap: 'customers.view',
        description: 'Most-wishlisted products + who saved them.',
      },
    ],
  },
  {
    key: 'media',
    label: 'Media',
    href: '/admin/media',
    cap: 'media.manage',
    description: 'Platform-wide image and file library.',
  },
  {
    key: 'seo',
    label: 'SEO',
    href: '/admin/seo',
    cap: 'seo.manage',
    soon: true,
    description: 'Metadata, Open Graph, sitemap and redirects.',
  },
  {
    key: 'translations',
    label: 'Translations',
    href: '/admin/translations',
    cap: 'translations.manage',
    description: 'Hebrew / English content coverage.',
  },
  {
    key: 'marketing',
    label: 'Marketing',
    href: '/admin/marketing',
    cap: 'content.manage',
    soon: true,
    description: 'Promotions, banners and campaigns.',
  },
  {
    key: 'orders',
    label: 'Orders',
    href: '/admin/orders',
    cap: 'orders.view',
    description: 'Order list, details and statuses.',
  },
  {
    key: 'customers',
    label: 'Customers',
    href: '/admin/customers',
    cap: 'customers.view',
    description: 'Customer records, history and leads.',
  },
  {
    key: 'analytics',
    label: 'Analytics',
    href: '/admin/analytics',
    soon: true,
    description: 'Traffic, sales and conversion insights.',
  },
  {
    key: 'settings',
    label: 'Settings',
    href: '/admin/settings',
    cap: 'settings.manage',
    description: 'Store brand, contact, social and shipping settings.',
  },
  {
    key: 'system',
    label: 'System',
    href: '/admin/system',
    cap: 'staff.manage',
    description: 'Staff, roles and system health.',
  },
];

/** Visible to this role? (no cap = visible to all staff). */
function visible(can: CapabilityCheck, item: { cap?: Capability }): boolean {
  return !item.cap || can(item.cap);
}

/**
 * Top-level sidebar entries for a role, in registry order. Children are NOT
 * flattened into the sidebar — a section links to its landing page; its child
 * modules appear on the overview grid (and, later, in an expandable sub-nav).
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
 * children when present (Catalog → Products/Categories/…), otherwise the section
 * itself is the card. Dashboard is excluded (it IS the overview page). A hidden
 * parent hides its children.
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
