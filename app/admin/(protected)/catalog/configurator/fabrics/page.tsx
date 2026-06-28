import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { listFabricCatalogs } from '@/lib/server/admin/fabric-catalogs';
import { FabricCatalogsTable } from '@/components/admin/fabric-catalogs-table';

// Auth-gated + always fresh (reflects edits immediately).
export const dynamic = 'force-dynamic';

export default async function FabricCatalogsListPage({ searchParams }: { searchParams: { q?: string } }) {
  const { profile } = await requireCapability('catalog.view');
  const canManage = hasCapability(profile.role, 'catalog.manage');

  const q = searchParams.q?.trim() || '';
  const rows = await listFabricCatalogs({ q });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Fabric Catalogs</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {rows.length} catalog{rows.length === 1 ? '' : 's'} · the global fabric library
          </p>
        </div>
        {canManage && (
          <Link
            href="/admin/catalog/configurator/fabrics/new"
            prefetch
            className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            <Plus size={15} /> New catalog
          </Link>
        )}
      </div>

      <FabricCatalogsTable rows={rows} q={q} canManage={canManage} />
    </div>
  );
}
