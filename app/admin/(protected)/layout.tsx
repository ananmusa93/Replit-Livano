import { requireAdmin } from '@/lib/auth/admin';
import { hasCapability, type Capability } from '@/lib/config/permissions';
import { AdminShell, type AdminNavItem } from '../_components/admin-shell';

// Auth-gated: must run the guard on every request (never serve a static cache).
export const dynamic = 'force-dynamic';

/**
 * Gated layout for every admin page under /admin (route group is URL-invisible,
 * so the overview lives at /admin). /admin/login is OUTSIDE this group → no
 * redirect loop. Nav items are filtered by capability; not-yet-built modules
 * render as disabled "בקרוב" entries until their phase ships.
 */

const NAV: { label: string; href: string; cap?: Capability; soon?: boolean }[] = [
  { label: 'Overview', href: '/admin' },
  { label: 'Orders', href: '/admin/orders', cap: 'orders.view', soon: true },
  { label: 'Customers', href: '/admin/customers', cap: 'customers.view', soon: true },
  { label: 'Catalog', href: '/admin/catalog', cap: 'catalog.view', soon: true },
  { label: 'Content', href: '/admin/content', cap: 'content.manage', soon: true },
  { label: 'Staff', href: '/admin/staff', cap: 'staff.manage', soon: true },
  { label: 'Settings', href: '/admin/settings', cap: 'settings.manage', soon: true },
];

export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();

  const nav: AdminNavItem[] = NAV.filter(
    (n) => !n.cap || hasCapability(profile.role, n.cap),
  ).map(({ label, href, soon }) => ({ label, href, soon: !!soon }));

  return (
    <AdminShell profile={profile} nav={nav}>
      {children}
    </AdminShell>
  );
}
