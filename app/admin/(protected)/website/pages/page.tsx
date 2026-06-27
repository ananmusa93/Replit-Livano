import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { listEditablePages } from '@/lib/server/admin/pages';
import { PagesList } from '@/components/admin/pages-list';

// Auth-gated + always fresh (reflects edits immediately).
export const dynamic = 'force-dynamic';

export default async function PagesListPage() {
  const { profile } = await requireCapability('pages.manage');
  const canManage = hasCapability(profile.role, 'pages.manage');
  const rows = await listEditablePages();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Pages</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Edit the About, FAQ, Contact, policy and blog-index pages. Each is a system page (edit-only).
        </p>
      </header>

      <PagesList rows={rows} canManage={canManage} />
    </div>
  );
}
