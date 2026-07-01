import { requireAdmin } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { navTreeForRole } from '@/lib/config/admin-nav';
import { AdminShell } from '../_components/admin-shell';

// Auth-gated: must run the guard on every request (never serve a static cache).
export const dynamic = 'force-dynamic';

/**
 * Gated layout for every admin page under /admin (route group is URL-invisible,
 * so the overview lives at /admin). /admin/login is OUTSIDE this group → no
 * redirect loop. The sidebar is built from the central nav registry
 * (lib/config/admin-nav.ts) filtered by capability — the SAME source that feeds
 * the overview grid, so the two can never drift. Not-yet-built modules render as
 * disabled "Soon" entries.
 */
export default async function ProtectedAdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireAdmin();
  const nav = navTreeForRole((cap) => hasCapability(profile.role, cap));

  return (
    <AdminShell profile={profile} nav={nav}>
      {children}
    </AdminShell>
  );
}
