'use client';

import { useMemo, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Pencil, Copy, ExternalLink, Trash2, ImageOff, Sparkles, Search } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { StoreImage } from '@/components/ui/store-image';
import { pick } from '@/lib/utils';
import type { AdminCategory } from '@/lib/server/admin/categories';
import {
  bulkCategoriesAction,
  duplicateCategoryAction,
  deleteCategoryAction,
} from '@/app/admin/(protected)/catalog/categories/actions';

/**
 * Categories list on the shared DataTable. Ordered by position (taxonomy order),
 * so columns aren't sortable; search + selection/bulk + per-row actions are the
 * interactions. All mutating affordances are gated on `canManage`.
 */

const TYPE_LABEL: Record<string, string> = { item: 'Item', room: 'Room', brand: 'Brand' };

function RowActions({ row, canManage }: { row: AdminCategory; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  const onDuplicate = () =>
    start(async () => {
      const res = await duplicateCategoryAction(row.id);
      if (res.ok) {
        toast.success('Category duplicated (hidden).');
        router.push(`/admin/catalog/categories/${res.id}`);
      } else toast.error(res.error);
    });

  const onDelete = () => {
    const name = pick(row.name, 'en') || pick(row.name, 'he') || 'this category';
    if (!window.confirm(`Delete "${name}"? Products keep existing; only the category and its links are removed.`)) return;
    start(async () => {
      const res = await deleteCategoryAction(row.id);
      if (res.ok) {
        toast.success('Category deleted.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  return (
    <div className="flex items-center justify-end gap-1.5">
      {/* Only visible categories resolve on the storefront — hidden ones 404. */}
      {row.isVisible && (
        <Link href={`/shop/${row.slug}`} target="_blank" rel="noopener noreferrer" title="Preview on the storefront" className={iconBtn}>
          <ExternalLink size={15} />
        </Link>
      )}
      {canManage && (
        <>
          <Link href={`/admin/catalog/categories/${row.id}`} title="Edit" className={iconBtn}>
            <Pencil size={15} />
          </Link>
          <button type="button" onClick={onDuplicate} disabled={pending} title="Duplicate" className={iconBtn}>
            <Copy size={15} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={pending}
            title="Delete"
            className={`${iconBtn} hover:border-red-200 hover:bg-red-50 hover:text-red-600`}
          >
            <Trash2 size={15} />
          </button>
        </>
      )}
    </div>
  );
}

export function CategoriesTable({
  rows,
  q,
  canManage,
}: {
  rows: AdminCategory[];
  q: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const nameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of rows) m.set(c.id, pick(c.name, 'en') || pick(c.name, 'he') || '(untitled)');
    return m;
  }, [rows]);

  // Parent → child tree order with depth (for the indented hierarchy). When a
  // search is active the structure may be broken by filtering, so render flat.
  const { ordered, depthById } = useMemo(() => {
    const depthById = new Map<string, number>();
    if (q) {
      rows.forEach((r) => depthById.set(r.id, 0));
      return { ordered: rows, depthById };
    }
    const ids = new Set(rows.map((r) => r.id));
    const childrenOf = new Map<string, AdminCategory[]>();
    const roots: AdminCategory[] = [];
    for (const r of rows) {
      if (r.parentId && ids.has(r.parentId)) {
        const arr = childrenOf.get(r.parentId) ?? [];
        arr.push(r);
        childrenOf.set(r.parentId, arr);
      } else {
        roots.push(r); // top-level (no parent, or parent outside the current set)
      }
    }
    const ordered: AdminCategory[] = [];
    const visit = (node: AdminCategory, depth: number) => {
      depthById.set(node.id, depth);
      ordered.push(node);
      for (const child of childrenOf.get(node.id) ?? []) visit(child, depth + 1);
    };
    for (const root of roots) visit(root, 0);
    // Defensive: never drop a row (e.g. if a cycle ever slipped through).
    for (const r of rows) if (!depthById.has(r.id)) { depthById.set(r.id, 0); ordered.push(r); }
    return { ordered, depthById };
  }, [rows, q]);

  const columns: Column<AdminCategory>[] = [
    {
      key: 'name',
      header: 'Category',
      render: (c) => {
        const depth = depthById.get(c.id) ?? 0;
        const inner = (
          <>
            {depth > 0 && <span className="select-none text-sand-400" aria-hidden>└</span>}
            <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
              {c.imagePath ? (
                <StoreImage path={c.imagePath} alt="" fill context="thumb" className="object-cover" />
              ) : (
                <ImageOff size={15} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink group-hover:text-clay">
                {pick(c.name, 'en') || pick(c.name, 'he') || '(untitled)'}
              </span>
              <span className="block truncate text-xs text-ink-muted" dir="ltr">/{c.slug}</span>
            </span>
          </>
        );
        const style = depth > 0 ? { paddingInlineStart: depth * 20 } : undefined;
        return canManage ? (
          <Link href={`/admin/catalog/categories/${c.id}`} style={style} className="group flex items-center gap-3">
            {inner}
          </Link>
        ) : (
          <div style={style} className="flex items-center gap-3">{inner}</div>
        );
      },
    },
    {
      key: 'type',
      header: 'Type',
      render: (c) => (
        <span className="inline-flex rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
          {TYPE_LABEL[c.type] ?? c.type}
        </span>
      ),
    },
    {
      key: 'parent',
      header: 'Parent',
      render: (c) => (
        <span className="text-ink-muted">{c.parentId ? nameById.get(c.parentId) ?? '—' : '—'}</span>
      ),
    },
    {
      key: 'visible',
      header: 'Visible',
      render: (c) =>
        c.isVisible ? (
          <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Visible</span>
        ) : (
          <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">Hidden</span>
        ),
    },
    {
      key: 'flags',
      header: 'Featured',
      render: (c) =>
        c.isFeatured ? (
          <Sparkles size={14} className="text-clay" aria-label="Featured" />
        ) : (
          <span className="text-xs text-sand-400">—</span>
        ),
    },
    {
      key: 'products',
      header: 'Products',
      align: 'end',
      render: (c) => <span className="tabular-nums text-ink-muted">{c.productCount}</span>,
    },
    {
      key: 'position',
      header: 'Position',
      align: 'end',
      render: (c) => <span className="tabular-nums text-ink-muted">{c.position}</span>,
    },
  ];

  const toolbar = (
    <form method="get" className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[220px] flex-1">
        <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name or slug…"
          className="w-full rounded-lg border border-sand-300 bg-white py-2 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay"
        />
      </div>
      <button
        type="submit"
        className="rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        Search
      </button>
    </form>
  );

  return (
    <DataTable<AdminCategory>
      rows={ordered}
      columns={columns}
      getRowId={(c) => c.id}
      selectable={canManage}
      bulkActions={
        canManage
          ? [
              { key: 'show', label: 'Show' },
              { key: 'hide', label: 'Hide' },
              { key: 'delete', label: 'Delete', destructive: true },
            ]
          : []
      }
      onBulkAction={
        canManage
          ? async (action, ids) => {
              const res = await bulkCategoriesAction(action, ids);
              if (res.ok) {
                toast.success(`${res.count} categor${res.count === 1 ? 'y' : 'ies'} updated.`);
                router.refresh();
              } else toast.error(res.error);
            }
          : undefined
      }
      actions={(c) => <RowActions row={c} canManage={canManage} />}
      toolbar={toolbar}
      emptyMessage={q ? 'No categories match your search.' : 'No categories yet.'}
    />
  );
}
