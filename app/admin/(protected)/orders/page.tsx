import { requireCapability } from '@/lib/auth/admin';
import { listOrdersAdmin, getOrderStatusCounts, type OrderSort } from '@/lib/server/admin/orders';
import { OrdersTable } from '@/components/admin/orders-table';

// Auth-gated + always fresh.
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const SORT_KEYS: OrderSort[] = ['placed', 'total', 'status', 'number'];

export default async function OrdersListPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string; sort?: string; dir?: string; page?: string };
}) {
  await requireCapability('orders.view');

  const q = searchParams.q?.trim() || '';
  const status = searchParams.status?.trim() || '';
  const sortKey = (SORT_KEYS as string[]).includes(searchParams.sort ?? '') ? (searchParams.sort as OrderSort) : 'placed';
  const dir: 'asc' | 'desc' = searchParams.dir === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1);

  const [{ rows, total }, counts] = await Promise.all([
    listOrdersAdmin({ q, status, sort: sortKey, dir, page, pageSize: PAGE_SIZE }),
    getOrderStatusCounts(),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Orders</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {total} order{total === 1 ? '' : 's'}
        </p>
      </div>

      <OrdersTable
        rows={rows}
        total={total}
        page={page}
        pageCount={pageCount}
        sort={{ key: sortKey, dir }}
        q={q}
        status={status}
        counts={counts}
      />
    </div>
  );
}
