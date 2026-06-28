import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { listLandingPages } from '@/lib/server/admin/landing';
import { LandingList } from '@/components/admin/builder/landing-list';

export const dynamic = 'force-dynamic';

export default async function LandingPagesListPage() {
  await requireCapability('content.manage');
  const rows = await listLandingPages();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Landing pages</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Campaign and seasonal pages built with the Visual Builder. Live at <code>/lp/&lt;slug&gt;</code>.
          </p>
        </div>
        <Link
          href="/admin/website/landing/new"
          prefetch
          className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
        >
          <Plus size={15} /> New landing page
        </Link>
      </div>

      <LandingList rows={rows} />
    </div>
  );
}
