import type { LocalizedText } from '@/lib/utils';

/**
 * Admin RBAC — capability-based permissions.
 *
 * Design decision (2026-06-25, confirmed by owner): expose a SMALL set of roles
 * now — **Owner + Admin** — but gate every action on a granular CAPABILITY,
 * never on the role string. Adding a future scoped role (e.g. `order_manager`,
 * `catalog_editor`) is ONE entry in {@link ROLE_CAPABILITIES} — no backend
 * rewrite and no migration, because `profiles.role` is free TEXT validated here
 * in the app layer. UI + server actions ALWAYS check `hasCapability(role, cap)`.
 */

/** Every gated action in the admin. Add new capabilities here as modules ship. */
export const CAPABILITIES = [
  // Orders (Phase 1)
  'orders.view',
  'orders.manage', // create/edit orders + change status
  // Customers (Phase 1)
  'customers.view',
  'customers.manage',
  // Catalog (Phase 2)
  'catalog.view',
  'catalog.manage', // products, categories, collections, images, configurator, fabrics
  // Content / merchandising (Phase 3)
  'content.manage', // hero, announcements, testimonials, IG, UGC, shop-the-look, blog, nav
  'media.manage', // storage / image library
  // Pages + i18n + SEO (Phase 5)
  'pages.manage',
  'translations.manage',
  'seo.manage',
  // Owner-scoped
  'settings.manage', // site settings (some owner-only)
  'staff.manage', // manage admin users + roles
  'billing.manage',
] as const;

export type Capability = (typeof CAPABILITIES)[number];

/** Role keys. `profiles.role` stores one of these as TEXT (extensible). */
export type Role = 'owner' | 'admin' | (string & {});

/** Capabilities reserved for the Owner only (Admin never receives these). */
export const OWNER_ONLY: Capability[] = ['staff.manage', 'billing.manage'];

/** Admin = everything EXCEPT the owner-only capabilities. */
const ADMIN_CAPS: Capability[] = CAPABILITIES.filter((c) => !OWNER_ONLY.includes(c));

/**
 * Role → capability set. Owner = all; Admin = all-except-owner-only.
 *
 * To add a scoped role later, add an entry here, e.g.:
 *   order_manager: ['orders.view', 'orders.manage', 'customers.view', 'customers.manage'],
 * Nothing else in the backend changes.
 */
export const ROLE_CAPABILITIES: Record<string, Capability[]> = {
  owner: [...CAPABILITIES],
  admin: ADMIN_CAPS,
};

/** Roles exposed in the admin UI today. Extend as scoped roles are introduced. */
export const ROLES: { key: string; label: LocalizedText; description: LocalizedText }[] = [
  {
    key: 'owner',
    label: { he: 'בעלים', en: 'Owner' },
    description: {
      he: 'שליטה מלאה — כולל הגדרות בעלים, ניהול צוות והרשאות',
      en: 'Full control — including owner settings, staff management and permissions',
    },
  },
  {
    key: 'admin',
    label: { he: 'מנהל', en: 'Admin' },
    description: {
      he: 'ניהול תוכן, מוצרים, הזמנות, לקוחות ומדיה — ללא הגדרות בעלים',
      en: 'Manage content, products, orders, customers and media — no owner-only settings',
    },
  },
];

const ROLE_LABEL_MAP: Record<string, LocalizedText> = Object.fromEntries(
  ROLES.map((r) => [r.key, r.label]),
);

/** Capabilities granted to a role (empty for unknown/blank roles). */
export function roleCapabilities(role: Role | null | undefined): Capability[] {
  if (!role) return [];
  return ROLE_CAPABILITIES[role] ?? [];
}

/** Does this role grant the given capability? Single source of truth for gating. */
export function hasCapability(role: Role | null | undefined, cap: Capability): boolean {
  return roleCapabilities(role).includes(cap);
}

/** Is this a role the app knows how to authorize? */
export function isValidRole(role: string | null | undefined): boolean {
  return !!role && role in ROLE_CAPABILITIES;
}

/** Bilingual label for a role key (falls back to the raw key). */
export function roleLabel(role: string): LocalizedText {
  return ROLE_LABEL_MAP[role] ?? { he: role, en: role };
}
