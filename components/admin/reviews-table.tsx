'use client';

import { useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams, useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Star, Check, EyeOff, Trash2 } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { pick, cn } from '@/lib/utils';
import type { AdminReviewRow, ReviewStatusFilter } from '@/lib/server/admin/reviews';
import { setReviewVisibleAction, deleteReviewAction } from '@/app/admin/(protected)/catalog/reviews/actions';

function fmtDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function Stars({ value }: { value: number }) {
  const full = Math.round(value);
  return (
    <span className="inline-flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`h-3.5 w-3.5 ${i < full ? 'fill-clay text-clay' : 'fill-sand-300 text-sand-300'}`} />
      ))}
    </span>
  );
}

function RowActions({ row }: { row: AdminReviewRow }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const btn =
    'inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-sand-300 px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay disabled:opacity-50';

  const toggle = () =>
    start(async () => {
      const res = await setReviewVisibleAction(row.id, !row.isVisible);
      if (res.ok) {
        toast.success(row.isVisible ? 'Review hidden.' : 'Review approved.');
        router.refresh();
      } else toast.error(res.error);
    });

  const remove = () => {
    if (!window.confirm(`Delete this review by ${row.author}? This cannot be undone.`)) return;
    start(async () => {
      const res = await deleteReviewAction(row.id);
      if (res.ok) {
        toast.success('Review deleted.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  return (
    <div className="flex items-center justify-end gap-1.5">
      <button type="button" onClick={toggle} disabled={pending} className={btn}>
        {row.isVisible ? (
          <>
            <EyeOff size={14} /> Hide
          </>
        ) : (
          <>
            <Check size={14} /> Approve
          </>
        )}
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={pending}
        title="Delete"
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

export function ReviewsTable({
  rows,
  page,
  pageCount,
  status,
  counts,
}: {
  rows: AdminReviewRow[];
  page: number;
  pageCount: number;
  status: ReviewStatusFilter;
  counts: { pending: number; visible: number; all: number };
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const tabHref = (s: ReviewStatusFilter) => {
    const sp = new URLSearchParams(searchParams?.toString() ?? '');
    sp.set('status', s);
    sp.delete('page');
    return `${pathname}?${sp.toString()}`;
  };

  const TABS: { key: ReviewStatusFilter; label: string; count: number }[] = [
    { key: 'pending', label: 'Pending', count: counts.pending },
    { key: 'visible', label: 'Approved', count: counts.visible },
    { key: 'all', label: 'All', count: counts.all },
  ];

  const columns: Column<AdminReviewRow>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (r) => (
        <Link href={`/admin/catalog/products/${r.productId}`} className="font-medium text-ink hover:text-clay">
          {pick(r.productName, 'en') || pick(r.productName, 'he') || '(product)'}
        </Link>
      ),
    },
    {
      key: 'review',
      header: 'Review',
      render: (r) => (
        <div className="min-w-0 max-w-md">
          <div className="flex items-center gap-2">
            <span className="font-medium text-ink">{r.author || '—'}</span>
            {r.city && <span className="text-xs text-ink-muted">{r.city}</span>}
            <Stars value={r.rating} />
          </div>
          <p className="mt-0.5 line-clamp-2 text-xs text-ink-muted">{pick(r.text, 'en') || pick(r.text, 'he')}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) =>
        r.isVisible ? (
          <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">Approved</span>
        ) : (
          <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Pending</span>
        ),
    },
    {
      key: 'date',
      header: 'Date',
      render: (r) => <span className="whitespace-nowrap text-ink-muted">{fmtDate(r.createdAt)}</span>,
    },
  ];

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={tabHref(t.key)}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay',
            status === t.key ? 'border-clay bg-clay/10 text-clay' : 'border-sand-300 bg-white text-ink-muted hover:bg-sand-100',
          )}
        >
          {t.label}
          <span className="tabular-nums text-xs opacity-70">{t.count}</span>
        </Link>
      ))}
    </div>
  );

  return (
    <DataTable<AdminReviewRow>
      rows={rows}
      columns={columns}
      getRowId={(r) => r.id}
      page={page}
      pageCount={pageCount}
      actions={(r) => <RowActions row={r} />}
      toolbar={toolbar}
      emptyMessage={status === 'pending' ? 'No reviews awaiting moderation.' : 'No reviews.'}
    />
  );
}
