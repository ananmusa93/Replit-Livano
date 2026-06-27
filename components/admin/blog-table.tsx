'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Pencil, Copy, ExternalLink, Trash2, ImageOff, Search } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { StoreImage } from '@/components/ui/store-image';
import { pick } from '@/lib/utils';
import type { AdminBlogPost } from '@/lib/server/admin/blog';
import {
  bulkBlogAction,
  duplicateBlogPostAction,
  deleteBlogPostAction,
} from '@/app/admin/(protected)/website/blog/actions';

/**
 * Blog posts list on the shared DataTable. Ordered newest-first (published_at);
 * search + status filter (URL-driven GET form); selection/bulk + per-row actions.
 * Mutating affordances gated on `canManage`; auth enforced server-side.
 */

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function StatusBadge({ status }: { status: string }) {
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

function RowActions({ row, canManage }: { row: AdminBlogPost; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  const onDuplicate = () =>
    start(async () => {
      const res = await duplicateBlogPostAction(row.id);
      if (res.ok) {
        toast.success('Post duplicated as a draft.');
        router.push(`/admin/website/blog/${res.id}`);
      } else toast.error(res.error);
    });

  const onDelete = () => {
    const name = pick(row.title, 'en') || pick(row.title, 'he') || 'this post';
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteBlogPostAction(row.id);
      if (res.ok) {
        toast.success('Post deleted.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  return (
    <div className="flex items-center justify-end gap-1.5">
      {row.status === 'published' && (
        <Link href={`/blog/${row.slug}`} target="_blank" rel="noopener noreferrer" title="Preview on the storefront" className={iconBtn}>
          <ExternalLink size={15} />
        </Link>
      )}
      {canManage && (
        <>
          <Link href={`/admin/website/blog/${row.id}`} title="Edit" className={iconBtn}>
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

export function BlogTable({
  rows,
  q,
  status,
  canManage,
}: {
  rows: AdminBlogPost[];
  q: string;
  status: string;
  canManage: boolean;
}) {
  const router = useRouter();

  const columns: Column<AdminBlogPost>[] = [
    {
      key: 'title',
      header: 'Post',
      render: (p) => {
        const inner = (
          <>
            <span className="relative grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
              {p.coverPath ? (
                <StoreImage path={p.coverPath} alt="" fill context="thumb" className="object-cover" />
              ) : (
                <ImageOff size={16} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink group-hover:text-clay">
                {pick(p.title, 'en') || pick(p.title, 'he') || '(untitled)'}
              </span>
              <span className="block truncate text-xs text-ink-muted" dir="ltr">/blog/{p.slug}</span>
            </span>
          </>
        );
        return canManage ? (
          <Link href={`/admin/website/blog/${p.id}`} className="group flex items-center gap-3">
            {inner}
          </Link>
        ) : (
          <div className="flex items-center gap-3">{inner}</div>
        );
      },
    },
    {
      key: 'category',
      header: 'Category',
      render: (p) => {
        const c = pick(p.category, 'en') || pick(p.category, 'he');
        return c ? (
          <span className="inline-flex rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-medium text-ink-muted">{c}</span>
        ) : (
          <span className="text-xs text-sand-400">—</span>
        );
      },
    },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    {
      key: 'published',
      header: 'Published',
      align: 'end',
      render: (p) => <span className="whitespace-nowrap text-xs text-ink-muted">{fmtDate(p.publishedAt)}</span>,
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
      <select
        name="status"
        defaultValue={status}
        className="rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay"
      >
        <option value="">All statuses</option>
        <option value="published">Published</option>
        <option value="draft">Draft</option>
        <option value="archived">Archived</option>
      </select>
      <button
        type="submit"
        className="rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        Filter
      </button>
    </form>
  );

  return (
    <DataTable<AdminBlogPost>
      rows={rows}
      columns={columns}
      getRowId={(p) => p.id}
      selectable={canManage}
      bulkActions={
        canManage
          ? [
              { key: 'publish', label: 'Publish' },
              { key: 'draft', label: 'Move to draft' },
              { key: 'archive', label: 'Archive' },
              { key: 'delete', label: 'Delete', destructive: true },
            ]
          : []
      }
      onBulkAction={
        canManage
          ? async (action, ids) => {
              const res = await bulkBlogAction(action, ids);
              if (res.ok) {
                toast.success(`${res.count} post${res.count === 1 ? '' : 's'} updated.`);
                router.refresh();
              } else toast.error(res.error);
            }
          : undefined
      }
      actions={(p) => <RowActions row={p} canManage={canManage} />}
      toolbar={toolbar}
      emptyMessage={q || status ? 'No posts match your filters.' : 'No posts yet.'}
    />
  );
}
