import { requireCapability } from '@/lib/auth/admin';
import { listCustomersAdmin, type CustomerSort } from '@/lib/server/admin/customers';
import { CustomersTable } from '@/components/admin/customers-table';

// Auth-gated + always fresh.
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const SORT_KEYS: CustomerSort[] = ['name', 'email', 'created'];

export default async function CustomersListPage({
  searchParams,
}: {
  searchParams: { q?: string; sort?: string; dir?: string; page?: string };
}) {
  await requireCapability('customers.view');

  const q = searchParams.q?.trim() || '';
  const sortKey = (SORT_KEYS as string[]).includes(searchParams.sort ?? '') ? (searchParams.sort as CustomerSort) : 'created';
  const dir: 'asc' | 'desc' = searchParams.dir === 'asc' ? 'asc' : 'desc';
  const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1);

  const { rows, total } = await listCustomersAdmin({ q, sort: sortKey, dir, page, pageSize: PAGE_SIZE });
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Customers</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {total} customer{total === 1 ? '' : 's'}
        </p>
      </div>

      <CustomersTable rows={rows} page={page} pageCount={pageCount} sort={{ key: sortKey, dir }} q={q} />
    </div>
  );
}
