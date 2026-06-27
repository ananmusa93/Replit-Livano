'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  ChevronsUpDown,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Loader2,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Reusable admin list table (phase1.md "List Pages"): sortable headers,
 * pagination, row selection + bulk actions, and an empty state — the shared
 * spine for every management screen so they look and behave identically.
 *
 * Sort + pagination are URL-driven (`?sort=&dir=&page=`) so the PAGE stays a
 * fast Server Component that reads searchParams; only row selection (a bulk
 * action needs it) is client state. Search/filter live in the `toolbar` slot the
 * page provides (a GET form), keeping all query state in the URL.
 */

export type SortDir = 'asc' | 'desc';

export type Column<T> = {
  /** Stable key; also the `?sort` value when `sortable`. */
  key: string;
  header: string;
  /** Cell renderer. Columns own their own links (no nested-interactive rows). */
  render: (row: T) => React.ReactNode;
  sortable?: boolean;
  align?: 'start' | 'end' | 'center';
  /** Extra classes on the cell + header. */
  className?: string;
};

export type BulkAction = { key: string; label: string; destructive?: boolean };

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  sort,
  page = 1,
  pageCount = 1,
  selectable = false,
  bulkActions = [],
  onBulkAction,
  actions,
  toolbar,
  emptyMessage = 'No records found.',
}: {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  /** Current sort, from the page's searchParams. */
  sort?: { key: string; dir: SortDir };
  page?: number;
  pageCount?: number;
  selectable?: boolean;
  bulkActions?: BulkAction[];
  /** Invoked with the chosen action + selected ids. May be a Server Action. */
  onBulkAction?: (action: string, ids: string[]) => void | Promise<void>;
  /** Optional per-row actions cell (menu, quick links). */
  actions?: (row: T) => React.ReactNode;
  /** Search / filter controls rendered above the table. */
  toolbar?: React.ReactNode;
  emptyMessage?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  const rowIds = useMemo(() => rows.map(getRowId), [rows, getRowId]);

  // Prune selection to ids still present after a navigation / data change.
  useEffect(() => {
    setSelected((prev) => {
      const next = new Set<string>();
      for (const id of rowIds) if (prev.has(id)) next.add(id);
      return next.size === prev.size ? prev : next;
    });
  }, [rowIds]);

  const buildHref = (changes: Record<string, string | number | null>) => {
    const sp = new URLSearchParams(searchParams?.toString() ?? '');
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') sp.delete(k);
      else sp.set(k, String(v));
    }
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const sortHref = (key: string) => {
    const nextDir: SortDir = sort?.key === key && sort.dir === 'asc' ? 'desc' : 'asc';
    return buildHref({ sort: key, dir: nextDir, page: 1 });
  };

  const allSelected = rowIds.length > 0 && rowIds.every((id) => selected.has(id));
  const someSelected = selected.size > 0 && !allSelected;

  const toggleAll = () =>
    setSelected(allSelected ? new Set() : new Set(rowIds));
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const runBulk = (action: string) => {
    if (!onBulkAction || selected.size === 0) return;
    const ids = Array.from(selected);
    startTransition(async () => {
      await onBulkAction(action, ids);
      setSelected(new Set());
    });
  };

  const colCount = columns.length + (selectable ? 1 : 0) + (actions ? 1 : 0);

  return (
    <div className="space-y-4">
      {toolbar}

      {/* Bulk action bar */}
      {selectable && selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-clay/30 bg-clay/5 px-4 py-2.5">
          <span className="text-sm font-medium text-ink">
            {selected.size} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActions.map((a) => (
              <button
                key={a.key}
                type="button"
                disabled={pending}
                onClick={() => runBulk(a.key)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50',
                  a.destructive
                    ? 'text-red-700 hover:bg-red-50'
                    : 'text-ink hover:bg-white',
                )}
              >
                {pending && <Loader2 size={13} className="animate-spin" />}
                {a.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ms-auto inline-flex items-center gap-1 text-xs text-ink-muted hover:text-ink"
          >
            <X size={13} /> Clear
          </button>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-sand-200 text-xs uppercase tracking-wide text-ink-muted">
              {selectable && (
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = someSelected;
                    }}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    'px-4 py-3 font-medium',
                    col.align === 'end' ? 'text-end' : col.align === 'center' ? 'text-center' : 'text-start',
                    col.className,
                  )}
                >
                  {col.sortable ? (
                    <Link
                      href={sortHref(col.key)}
                      className="inline-flex items-center gap-1 hover:text-ink"
                      scroll={false}
                    >
                      {col.header}
                      <SortIcon active={sort?.key === col.key} dir={sort?.dir} />
                    </Link>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
              {actions && <th className="px-4 py-3 text-end font-medium">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={colCount} className="px-4 py-16 text-center text-sm text-ink-muted">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const id = getRowId(row);
                const isSel = selected.has(id);
                return (
                  <tr
                    key={id}
                    className={cn(
                      'border-b border-sand-100 last:border-0 hover:bg-sand-50',
                      isSel && 'bg-clay/5',
                    )}
                  >
                    {selectable && (
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          aria-label="Select row"
                          checked={isSel}
                          onChange={() => toggleOne(id)}
                          className="h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          'px-4 py-3',
                          col.align === 'end' ? 'text-end' : col.align === 'center' ? 'text-center' : 'text-start',
                          col.className,
                        )}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                    {actions && <td className="px-4 py-3 text-end">{actions(row)}</td>}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pageCount > 1 && (
        <Pagination page={page} pageCount={pageCount} buildHref={buildHref} />
      )}
    </div>
  );
}

function SortIcon({ active, dir }: { active?: boolean; dir?: SortDir }) {
  if (!active) return <ChevronsUpDown size={13} className="text-sand-400" />;
  return dir === 'asc' ? <ChevronUp size={13} className="text-clay" /> : <ChevronDown size={13} className="text-clay" />;
}

/** Compact pager: 1 … 4 5 [6] 7 8 … 20 */
function pageItems(page: number, pageCount: number): (number | '…')[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const out: (number | '…')[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);
  if (start > 2) out.push('…');
  for (let i = start; i <= end; i++) out.push(i);
  if (end < pageCount - 1) out.push('…');
  out.push(pageCount);
  return out;
}

function Pagination({
  page,
  pageCount,
  buildHref,
}: {
  page: number;
  pageCount: number;
  buildHref: (changes: Record<string, string | number | null>) => string;
}) {
  const items = pageItems(page, pageCount);
  const linkCls =
    'inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-sand-300 px-2 text-sm text-ink transition-colors hover:bg-sand-100';
  const disabledCls = 'pointer-events-none opacity-40';

  return (
    <nav className="flex items-center justify-center gap-1.5" aria-label="Pagination">
      <Link
        href={buildHref({ page: page - 1 })}
        scroll={false}
        aria-label="Previous page"
        className={cn(linkCls, page <= 1 && disabledCls)}
      >
        <ChevronLeft size={15} />
      </Link>
      {items.map((it, i) =>
        it === '…' ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-ink-muted">
            …
          </span>
        ) : (
          <Link
            key={it}
            href={buildHref({ page: it })}
            scroll={false}
            aria-current={it === page ? 'page' : undefined}
            className={cn(linkCls, it === page && 'border-clay bg-clay/10 font-semibold text-clay')}
          >
            {it}
          </Link>
        ),
      )}
      <Link
        href={buildHref({ page: page + 1 })}
        scroll={false}
        aria-label="Next page"
        className={cn(linkCls, page >= pageCount && disabledCls)}
      >
        <ChevronRight size={15} />
      </Link>
    </nav>
  );
}
