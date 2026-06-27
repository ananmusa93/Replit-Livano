import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { listCategories } from '@/lib/server/admin/categories';
import { CategoriesTable } from '@/components/admin/categories-table';

// Auth-gated + always fresh (reflects edits immediately).
export const dynamic = 'force-dynamic';

export default async function CategoriesListPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const { profile } = await requireCapability('catalog.view');
  const canManage = hasCapability(profile.role, 'catalog.manage');

  const q = searchParams.q?.trim() || '';
  const rows = await listCategories({ q });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Categories</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {rows.length} categor{rows.length === 1 ? 'y' : 'ies'}
          </p>
        </div>
        {canManage && (
          <Link
            href="/admin/catalog/categories/new"
            prefetch
            className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            <Plus size={15} /> New category
          </Link>
        )}
      </div>

      <CategoriesTable rows={rows} q={q} canManage={canManage} />
    </div>
  );
}
