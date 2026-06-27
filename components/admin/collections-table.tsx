'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Pencil, Copy, Trash2, ImageOff, Sparkles, Search } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { StoreImage } from '@/components/ui/store-image';
import { pick } from '@/lib/utils';
import type { AdminCollection } from '@/lib/server/admin/collections';
import {
  bulkCollectionsAction,
  duplicateCollectionAction,
  deleteCollectionAction,
} from '@/app/admin/(protected)/catalog/collections/actions';

/**
 * Collections list on the shared DataTable. Ordered by position; search +
 * selection/bulk-delete + per-row actions. Collections have no public detail
 * route yet, so there's no Preview action.
 */

function RowActions({ row, canManage }: { row: AdminCollection; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  if (!canManage) return null;

  const onDuplicate = () =>
    start(async () => {
      const res = await duplicateCollectionAction(row.id);
      if (res.ok) {
        toast.success('Collection duplicated.');
        router.push(`/admin/catalog/collections/${res.id}`);
      } else toast.error(res.error);
    });

  const onDelete = () => {
    const name = pick(row.title, 'en') || pick(row.title, 'he') || 'this collection';
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteCollectionAction(row.id);
      if (res.ok) {
        toast.success('Collection deleted.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  return (
    <div className="flex items-center justify-end gap-1.5">
      <Link href={`/admin/catalog/collections/${row.id}`} title="Edit" className={iconBtn}>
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
    </div>
  );
}

export function CollectionsTable({
  rows,
  q,
  canManage,
}: {
  rows: AdminCollection[];
  q: string;
  canManage: boolean;
}) {
  const router = useRouter();

  const columns: Column<AdminCollection>[] = [
    {
      key: 'title',
      header: 'Collection',
      render: (c) => {
        const inner = (
          <>
            <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
              {c.imagePath ? (
                <StoreImage path={c.imagePath} alt="" fill context="thumb" className="object-cover" />
              ) : (
                <ImageOff size={15} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink group-hover:text-clay">
                {pick(c.title, 'en') || pick(c.title, 'he') || '(untitled)'}
              </span>
              <span className="block truncate text-xs text-ink-muted" dir="ltr">/{c.slug}</span>
            </span>
          </>
        );
        return canManage ? (
          <Link href={`/admin/catalog/collections/${c.id}`} className="group flex items-center gap-3">
            {inner}
          </Link>
        ) : (
          <div className="flex items-center gap-3">{inner}</div>
        );
      },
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
          placeholder="Search title or slug…"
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
    <DataTable<AdminCollection>
      rows={rows}
      columns={columns}
      getRowId={(c) => c.id}
      selectable={canManage}
      bulkActions={canManage ? [{ key: 'delete', label: 'Delete', destructive: true }] : []}
      onBulkAction={
        canManage
          ? async (action, ids) => {
              const res = await bulkCollectionsAction(action, ids);
              if (res.ok) {
                toast.success(`${res.count} collection${res.count === 1 ? '' : 's'} deleted.`);
                router.refresh();
              } else toast.error(res.error);
            }
          : undefined
      }
      actions={(c) => <RowActions row={c} canManage={canManage} />}
      toolbar={toolbar}
      emptyMessage={q ? 'No collections match your search.' : 'No collections yet.'}
    />
  );
}
