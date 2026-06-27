import Link from 'next/link';
import { Pencil, ExternalLink, EyeOff } from 'lucide-react';
import { PAGE_GROUP_ORDER } from '@/lib/config/admin-pages';
import type { EditablePageRow } from '@/lib/server/admin/pages';

/**
 * Grouped list of the editable content pages (server-rendered, links only). System
 * pages are fixed, so this is a curated grid — not a DB-row table.
 */

function StatusChip({ status, hasRow }: { status: string | null; hasRow: boolean }) {
  if (!hasRow || !status) {
    return (
      <span className="inline-flex rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
        Default
      </span>
    );
  }
  const map: Record<string, string> = {
    published: 'bg-emerald-50 text-emerald-700',
    draft: 'bg-amber-50 text-amber-700',
    archived: 'bg-slate-100 text-slate-500',
  };
  const label = status === 'published' ? 'Published' : status === 'archived' ? 'Archived' : 'Draft';
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${map[status] ?? map.draft}`}>
      {label}
    </span>
  );
}

export function PagesList({ rows, canManage }: { rows: EditablePageRow[]; canManage: boolean }) {
  return (
    <div className="space-y-8">
      {PAGE_GROUP_ORDER.map((group) => {
        const items = rows.filter((r) => r.group === group);
        if (!items.length) return null;
        return (
          <section key={group}>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-muted">{group}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => (
                <div
                  key={p.slug}
                  className="flex h-full flex-col rounded-xl border border-sand-300 bg-white p-5 shadow-sm transition-colors hover:border-clay"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-ink">{p.label}</h3>
                    <div className="flex items-center gap-1.5">
                      {p.noindex && <EyeOff size={13} className="text-ink-muted" aria-label="Hidden from search" />}
                      <StatusChip status={p.status} hasRow={p.hasRow} />
                    </div>
                  </div>
                  <p className="flex-1 text-sm leading-relaxed text-ink-muted">{p.description}</p>
                  <div className="mt-4 flex items-center gap-4 border-t border-sand-100 pt-3 text-sm">
                    {canManage && (
                      <Link
                        href={`/admin/website/pages/${p.slug}`}
                        prefetch
                        className="inline-flex items-center gap-1.5 font-medium text-clay transition-colors hover:text-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                      >
                        <Pencil size={14} /> Edit
                      </Link>
                    )}
                    <Link
                      href={p.storefrontHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                    >
                      <ExternalLink size={14} /> View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
