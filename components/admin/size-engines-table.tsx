'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Pencil, Copy, Trash2, Search } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { pick } from '@/lib/utils';
import type { AdminSizeEngine } from '@/lib/server/admin/size-engines';
import {
  bulkSizeEnginesAction,
  duplicateSizeEngineAction,
  deleteSizeEngineAction,
} from '@/app/admin/(protected)/catalog/configurator/sizes/actions';

const LIST = '/admin/catalog/configurator/sizes';

function RowActions({ row, canManage }: { row: AdminSizeEngine; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  if (!canManage) return null;

  const onDuplicate = () =>
    start(async () => {
      const res = await duplicateSizeEngineAction(row.id);
      if (res.ok) {
        toast.success('Size engine duplicated.');
        router.push(`${LIST}/${res.id}`);
      } else toast.error(res.error);
    });

  const onDelete = () => {
    const name = pick(row.name, 'en') || pick(row.name, 'he') || 'this size engine';
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteSizeEngineAction(row.id);
      if (res.ok) {
        toast.success('Size engine deleted.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  return (
    <div className="flex items-center justify-end gap-1.5">
      <Link href={`${LIST}/${row.id}`} title="Edit" className={iconBtn}>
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

export function SizeEnginesTable({ rows, q, canManage }: { rows: AdminSizeEngine[]; q: string; canManage: boolean }) {
  const router = useRouter();

  const columns: Column<AdminSizeEngine>[] = [
    {
      key: 'name',
      header: 'Size engine',
      render: (e) => {
        const inner = (
          <span className="min-w-0">
            <span className="block truncate font-medium text-ink group-hover:text-clay">
              {pick(e.name, 'en') || pick(e.name, 'he') || '(untitled)'}
            </span>
            <span className="block truncate text-xs text-ink-muted" dir="ltr">/{e.slug}</span>
          </span>
        );
        return canManage ? (
          <Link href={`${LIST}/${e.id}`} className="group flex items-center gap-3">
            {inner}
          </Link>
        ) : (
          <div className="flex items-center gap-3">{inner}</div>
        );
      },
    },
    {
      key: 'dims',
      header: 'Sizes',
      render: (e) => (
        <span className="text-xs text-ink-muted">
          {e.config.widths.length} widths × {e.config.lengths.length} lengths
          {e.config.allowOther ? ' · custom' : ''}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (e) =>
        e.isActive ? (
          <span className="inline-flex rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
        ) : (
          <span className="inline-flex rounded-full bg-sand-100 px-2 py-0.5 text-xs font-medium text-ink-muted">Inactive</span>
        ),
    },
    {
      key: 'position',
      header: 'Position',
      align: 'end',
      render: (e) => <span className="tabular-nums text-ink-muted">{e.position}</span>,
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
    <DataTable<AdminSizeEngine>
      rows={rows}
      columns={columns}
      getRowId={(e) => e.id}
      selectable={canManage}
      bulkActions={canManage ? [{ key: 'delete', label: 'Delete', destructive: true }] : []}
      onBulkAction={
        canManage
          ? async (action, ids) => {
              const res = await bulkSizeEnginesAction(action, ids);
              if (res.ok) {
                toast.success(`${res.count} size engine${res.count === 1 ? '' : 's'} deleted.`);
                router.refresh();
              } else toast.error(res.error);
            }
          : undefined
      }
      actions={(e) => <RowActions row={e} canManage={canManage} />}
      toolbar={toolbar}
      emptyMessage={q ? 'No size engines match your search.' : 'No size engines yet.'}
    />
  );
}
