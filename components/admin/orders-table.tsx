'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { pick, formatPrice, cn } from '@/lib/utils';
import {
  ORDER_STATUSES,
  orderStatusBadge,
  orderStatusLabel,
  paymentStatusBadge,
  paymentStatusLabel,
  paymentMethodLabel,
} from '@/lib/config/order-statuses';
import type { AdminOrderListRow } from '@/lib/server/admin/orders';

/**
 * Orders list on the shared DataTable. Status summary chips (clickable URL
 * filters) + search; URL-driven sort + pagination. Each row links to the detail
 * page. Read-only here — status/payment changes happen on the detail page.
 */

function fmtDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function OrdersTable({
  rows,
  total,
  page,
  pageCount,
  sort,
  q,
  status,
  counts,
}: {
  rows: AdminOrderListRow[];
  total: number;
  page: number;
  pageCount: number;
  sort?: { key: string; dir: 'asc' | 'desc' };
  q: string;
  status: string;
  counts: Record<string, number>;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filterHref = (nextStatus: string | null) => {
    const sp = new URLSearchParams(searchParams?.toString() ?? '');
    if (nextStatus) sp.set('status', nextStatus);
    else sp.delete('status');
    sp.delete('page');
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const totalAll = Object.values(counts).reduce((s, n) => s + n, 0);

  const chip = (label: string, value: string | null, count: number, active: boolean) => (
    <Link
      key={value ?? 'all'}
      href={filterHref(value)}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay',
        active ? 'border-clay bg-clay/10 text-clay' : 'border-sand-300 bg-white text-ink-muted hover:bg-sand-100',
      )}
    >
      {label}
      <span className="tabular-nums text-xs opacity-70">{count}</span>
    </Link>
  );

  const columns: Column<AdminOrderListRow>[] = [
    {
      key: 'number',
      header: 'Order',
      sortable: true,
      render: (o) => (
        <Link href={`/admin/orders/${o.id}`} className="font-medium text-ink hover:text-clay" dir="ltr">
          {o.orderNumber || '—'}
        </Link>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (o) => (
        <span className="min-w-0">
          <span className="block truncate text-ink">{o.customerName || '—'}</span>
          <span className="block truncate text-xs text-ink-muted" dir="ltr">{o.customerEmail}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (o) => (
        <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', orderStatusBadge(o.status))}>
          {pick(orderStatusLabel(o.status), 'en')}
        </span>
      ),
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (o) => (
        <span className="min-w-0">
          <span className={cn('inline-flex rounded-full px-2 py-0.5 text-xs font-medium', paymentStatusBadge(o.paymentStatus))}>
            {pick(paymentStatusLabel(o.paymentStatus), 'en')}
          </span>
          <span className="mt-0.5 block truncate text-xs text-ink-muted">{pick(paymentMethodLabel(o.paymentMethod), 'en')}</span>
        </span>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'end',
      sortable: true,
      render: (o) => (
        <span className="tabular-nums text-ink" dir="ltr">
          {o.hasPriceOnRequest && o.total === 0 ? '—' : formatPrice(o.total, 'en')}
        </span>
      ),
    },
    {
      key: 'items',
      header: 'Items',
      align: 'end',
      render: (o) => <span className="tabular-nums text-ink-muted">{o.itemCount}</span>,
    },
    {
      key: 'placed',
      header: 'Date',
      sortable: true,
      render: (o) => <span className="whitespace-nowrap text-ink-muted">{fmtDate(o.placedAt)}</span>,
    },
  ];

  const toolbar = (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {chip('All', null, totalAll, !status)}
        {ORDER_STATUSES.map((s) => chip(pick(s.label, 'en'), s.value, counts[s.value] ?? 0, status === s.value))}
      </div>
      <form method="get" className="flex flex-wrap items-center gap-2">
        {status && <input type="hidden" name="status" value={status} />}
        <div className="relative min-w-[240px] flex-1">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search order #, name, email or phone…"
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
    </div>
  );

  return (
    <DataTable<AdminOrderListRow>
      rows={rows}
      columns={columns}
      getRowId={(o) => o.id}
      sort={sort}
      page={page}
      pageCount={pageCount}
      toolbar={toolbar}
      emptyMessage={q || status ? 'No orders match your filters.' : 'No orders yet.'}
    />
  );
}
