'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Pencil, Copy, Trash2, ImageOff, Search } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { StoreImage } from '@/components/ui/store-image';
import { pick, formatPrice } from '@/lib/utils';
import type { AdminAddon } from '@/lib/server/admin/addons';
import {
  bulkAddonsAction,
  duplicateAddonAction,
  deleteAddonAction,
} from '@/app/admin/(protected)/catalog/configurator/addons/actions';

const LIST = '/admin/catalog/configurator/addons';

function RowActions({ row, canManage }: { row: AdminAddon; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  if (!canManage) return null;

  const onDuplicate = () =>
    start(async () => {
      const res = await duplicateAddonAction(row.id);
      if (res.ok) {
        toast.success('Add-on duplicated.');
        router.push(`${LIST}/${res.id}`);
      } else toast.error(res.error);
    });

  const onDelete = () => {
    const name = pick(row.name, 'en') || pick(row.name, 'he') || 'this add-on';
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteAddonAction(row.id);
      if (res.ok) {
        toast.success('Add-on deleted.');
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

export function AddonsTable({ rows, q, canManage }: { rows: AdminAddon[]; q: string; canManage: boolean }) {
  const router = useRouter();

  const columns: Column<AdminAddon>[] = [
    {
      key: 'name',
      header: 'Add-on',
      render: (a) => {
        const inner = (
          <>
            <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
              {a.imagePath ? (
                <StoreImage path={a.imagePath} alt="" fill context="thumb" className="object-cover" />
              ) : (
                <ImageOff size={15} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink group-hover:text-clay">
                {pick(a.name, 'en') || pick(a.name, 'he') || '(untitled)'}
              </span>
              <span className="block truncate text-xs text-ink-muted" dir="ltr">/{a.slug}</span>
            </span>
          </>
        );
        return canManage ? (
          <Link href={`${LIST}/${a.id}`} className="group flex items-center gap-3">
            {inner}
          </Link>
        ) : (
          <div className="flex items-center gap-3">{inner}</div>
        );
      },
    },
    {
      key: 'price',
      header: 'Price',
      align: 'end',
      render: (a) => <span className="tabular-nums text-ink" dir="ltr">{formatPrice(a.price)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) =>
        a.isActive ? (
          <span className="inline-flex rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700">Active</span>
        ) : (
          <span className="inline-flex rounded-full bg-sand-100 px-2 py-0.5 text-xs font-medium text-ink-muted">Inactive</span>
        ),
    },
    {
      key: 'position',
      header: 'Position',
      align: 'end',
      render: (a) => <span className="tabular-nums text-ink-muted">{a.position}</span>,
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
    <DataTable<AdminAddon>
      rows={rows}
      columns={columns}
      getRowId={(a) => a.id}
      selectable={canManage}
      bulkActions={canManage ? [{ key: 'delete', label: 'Delete', destructive: true }] : []}
      onBulkAction={
        canManage
          ? async (action, ids) => {
              const res = await bulkAddonsAction(action, ids);
              if (res.ok) {
                toast.success(`${res.count} add-on${res.count === 1 ? '' : 's'} deleted.`);
                router.refresh();
              } else toast.error(res.error);
            }
          : undefined
      }
      actions={(a) => <RowActions row={a} canManage={canManage} />}
      toolbar={toolbar}
      emptyMessage={q ? 'No add-ons match your search.' : 'No add-ons yet.'}
    />
  );
}
