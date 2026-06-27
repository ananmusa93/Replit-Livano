'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  Pencil,
  Copy,
  ExternalLink,
  Trash2,
  ImageOff,
  Star,
  Sparkles,
  Search,
} from 'lucide-react';
import { DataTable, type Column, type SortDir } from './data-table';
import type { ProductListRow } from '@/lib/server/admin/products';
import { imageUrl } from '@/lib/storage';
import { discountBadge, pick } from '@/lib/utils';
import {
  bulkProductsAction,
  duplicateProductAction,
  deleteProductAction,
} from '@/app/admin/(protected)/catalog/products/actions';

/**
 * Products list, built on the shared DataTable (Slice 2). Sort + pagination are
 * URL-driven (DataTable owns that); search + status filter live in the toolbar
 * GET form (also URL-driven), so the PAGE stays a fast Server Component. Only the
 * selection/bulk + per-row write actions are client concerns and live here.
 *
 * All mutating affordances (bulk bar, row edit/duplicate/delete) are gated on
 * `canManage`; a view-only user sees just Preview. Authorization is still
 * enforced server-side in the actions — this only hides what they can't do.
 */

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  // Fixed UTC zone → server and client SSR render the same string (no hydration drift).
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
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

function RowActions({ row, canManage }: { row: ProductListRow; canManage: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const previewHref = `/product/${row.slug}`;
  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  const onDuplicate = () =>
    start(async () => {
      const res = await duplicateProductAction(row.id);
      if (res.ok) {
        toast.success('Product duplicated as a draft.');
        router.push(`/admin/catalog/products/${res.id}`);
      } else {
        toast.error(res.error);
      }
    });

  const onDelete = () => {
    const name = pick(row.name, 'en') || pick(row.name, 'he') || 'this product';
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteProductAction(row.id);
      if (res.ok) {
        toast.success('Product deleted.');
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="flex items-center justify-end gap-1.5">
      <Link
        href={previewHref}
        target="_blank"
        rel="noopener noreferrer"
        title="Preview on the storefront"
        className={iconBtn}
      >
        <ExternalLink size={15} />
      </Link>
      {canManage && (
        <>
          <Link href={`/admin/catalog/products/${row.id}`} title="Edit" className={iconBtn}>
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

export function ProductsTable({
  rows,
  page,
  pageCount,
  sort,
  q,
  status,
  canManage,
}: {
  rows: ProductListRow[];
  page: number;
  pageCount: number;
  sort: { key: string; dir: SortDir };
  q: string;
  status: string;
  canManage: boolean;
}) {
  const router = useRouter();

  const columns: Column<ProductListRow>[] = [
    {
      key: 'name',
      header: 'Product',
      sortable: true,
      render: (p) => {
        const inner = (
          <>
            <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
              {p.imagePath ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl(p.imagePath)} alt="" className="h-full w-full object-cover" />
              ) : (
                <ImageOff size={16} />
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium text-ink group-hover:text-clay">
                {pick(p.name, 'en') || pick(p.name, 'he') || '(untitled)'}
              </span>
              <span className="block truncate text-xs text-ink-muted" dir="ltr">
                /{p.slug}
              </span>
            </span>
          </>
        );
        // The name cell links to the (manage-gated) editor. For a view-only user
        // render it static so the click isn't a dead end at /admin?forbidden=1.
        return canManage ? (
          <Link href={`/admin/catalog/products/${p.id}`} className="group flex items-center gap-3">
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
      sortable: true,
      render: (p) => (
        <span dir="ltr" className="whitespace-nowrap text-ink">
          ₪{p.basePrice.toLocaleString()}
          {discountBadge(p, 'en') ? (
            <span className="ms-1 text-xs text-emerald-600">{discountBadge(p, 'en')}</span>
          ) : null}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (p) => <StatusBadge status={p.status} />,
    },
    {
      key: 'flags',
      header: 'Flags',
      render: (p) => (
        <div className="flex items-center gap-2 text-ink-muted">
          {p.isFeatured && <Sparkles size={14} className="text-clay" aria-label="Featured" />}
          {p.isBestSeller && <Star size={14} className="text-amber-500" aria-label="Best seller" />}
          {!p.isFeatured && !p.isBestSeller && <span className="text-xs text-sand-400">—</span>}
        </div>
      ),
    },
    {
      key: 'updated',
      header: 'Updated',
      sortable: true,
      render: (p) => (
        <span className="whitespace-nowrap text-xs text-ink-muted">{fmtDate(p.updatedAt)}</span>
      ),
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
          placeholder="Search name, slug or SKU…"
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
      {/* Preserve the active sort across a new search; page resets to 1 (omitted). */}
      <input type="hidden" name="sort" value={sort.key} />
      <input type="hidden" name="dir" value={sort.dir} />
      <button
        type="submit"
        className="rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        Filter
      </button>
    </form>
  );

  return (
    <DataTable<ProductListRow>
      rows={rows}
      columns={columns}
      getRowId={(p) => p.id}
      sort={sort}
      page={page}
      pageCount={pageCount}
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
              const res = await bulkProductsAction(action, ids);
              if (res.ok) {
                toast.success(`${res.count} product${res.count === 1 ? '' : 's'} updated.`);
                router.refresh();
              } else {
                toast.error(res.error);
              }
            }
          : undefined
      }
      actions={(p) => <RowActions row={p} canManage={canManage} />}
      toolbar={toolbar}
      emptyMessage={q || status ? 'No products match your filters.' : 'No products yet.'}
    />
  );
}
