'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { Pencil, Trash2, ExternalLink } from 'lucide-react';
import type { LandingListRow } from '@/lib/server/admin/landing';
import { deleteLandingAction } from '@/app/admin/(protected)/website/builder-actions';

/** Admin list of landing pages (name / slug / status) with edit, view and delete. */

function StatusChip({ status }: { status: string }) {
  const map: Record<string, string> = {
    published: 'bg-emerald-50 text-emerald-700',
    draft: 'bg-amber-50 text-amber-700',
    archived: 'bg-slate-100 text-slate-500',
  };
  const label = status === 'published' ? 'Published' : status === 'archived' ? 'Archived' : 'Draft';
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${map[status] ?? map.draft}`}>{label}</span>;
}

function Row({ row }: { row: LandingListRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const name = row.title.en || row.title.he || '(untitled)';

  const onDelete = () => {
    if (!window.confirm(`Delete the landing page “${name}”? This cannot be undone.`)) return;
    start(async () => {
      const r = await deleteLandingAction(row.id);
      if (r.ok) {
        toast.success('Landing page deleted.');
        router.refresh();
      } else toast.error(r.error);
    });
  };

  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  return (
    <div className="flex items-center gap-3 rounded-xl border border-sand-200 bg-white px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-ink">{name}</span>
          <StatusChip status={row.status} />
        </div>
        <code className="text-xs text-ink-muted">/lp/{row.slug}</code>
      </div>
      <Link href={`/admin/website/landing/${row.id}`} prefetch className={iconBtn} aria-label="Edit">
        <Pencil size={15} />
      </Link>
      <a href={`/lp/${row.slug}`} target="_blank" rel="noopener noreferrer" className={iconBtn} aria-label="View">
        <ExternalLink size={15} />
      </a>
      <button onClick={onDelete} disabled={pending} className={`${iconBtn} hover:bg-red-50 hover:text-red-600`} aria-label="Delete">
        <Trash2 size={15} />
      </button>
    </div>
  );
}

export function LandingList({ rows }: { rows: LandingListRow[] }) {
  if (!rows.length) {
    return (
      <div className="rounded-xl border border-dashed border-sand-300 bg-white p-10 text-center">
        <p className="text-sm text-ink-muted">No landing pages yet. Create one to start building a campaign or seasonal page.</p>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => (
        <Row key={row.id} row={row} />
      ))}
    </div>
  );
}
