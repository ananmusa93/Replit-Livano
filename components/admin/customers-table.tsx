'use client';

import Link from 'next/link';
import { Search } from 'lucide-react';
import { DataTable, type Column } from './data-table';
import { formatPrice } from '@/lib/utils';
import type { AdminCustomerListRow } from '@/lib/server/admin/customers';

/**
 * Customers list on the shared DataTable. Search + URL-driven sort + pagination;
 * each row links to the CRM profile. Order count / total spent / last order are
 * derived aggregates (display-only, not sortable in v1).
 */

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function CustomersTable({
  rows,
  page,
  pageCount,
  sort,
  q,
}: {
  rows: AdminCustomerListRow[];
  page: number;
  pageCount: number;
  sort?: { key: string; dir: 'asc' | 'desc' };
  q: string;
}) {
  const columns: Column<AdminCustomerListRow>[] = [
    {
      key: 'name',
      header: 'Customer',
      sortable: true,
      render: (c) => (
        <Link href={`/admin/customers/${c.id}`} className="group flex flex-col">
          <span className="font-medium text-ink group-hover:text-clay">{c.name || '—'}</span>
          <span className="truncate text-xs text-ink-muted" dir="ltr">{c.email}</span>
        </Link>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (c) => <span className="text-ink-muted" dir="ltr">{c.phone || '—'}</span>,
    },
    {
      key: 'city',
      header: 'City',
      render: (c) => <span className="text-ink-muted">{c.city || '—'}</span>,
    },
    {
      key: 'orders',
      header: 'Orders',
      align: 'end',
      render: (c) => <span className="tabular-nums text-ink">{c.orderCount}</span>,
    },
    {
      key: 'spent',
      header: 'Spent',
      align: 'end',
      render: (c) => <span className="tabular-nums text-ink" dir="ltr">{c.totalSpent > 0 ? formatPrice(c.totalSpent, 'en') : '—'}</span>,
    },
    {
      key: 'last',
      header: 'Last order',
      render: (c) => <span className="whitespace-nowrap text-ink-muted">{fmtDate(c.lastOrderAt)}</span>,
    },
  ];

  const toolbar = (
    <form method="get" className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[240px] flex-1">
        <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search name, email or phone…"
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
    <DataTable<AdminCustomerListRow>
      rows={rows}
      columns={columns}
      getRowId={(c) => c.id}
      sort={sort}
      page={page}
      pageCount={pageCount}
      toolbar={toolbar}
      emptyMessage={q ? 'No customers match your search.' : 'No customers yet.'}
    />
  );
}
