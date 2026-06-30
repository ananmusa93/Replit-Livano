import { requireCapability } from '@/lib/auth/admin';
import { listReviewsAdmin, getReviewStatusCounts, type ReviewStatusFilter } from '@/lib/server/admin/reviews';
import { ReviewsTable } from '@/components/admin/reviews-table';

// Auth-gated + always fresh.
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;
const STATUSES: ReviewStatusFilter[] = ['pending', 'approved', 'rejected', 'all'];

export default async function ReviewsPage({ searchParams }: { searchParams: { status?: string; page?: string } }) {
  await requireCapability('content.manage');

  const status: ReviewStatusFilter = (STATUSES as string[]).includes(searchParams.status ?? '')
    ? (searchParams.status as ReviewStatusFilter)
    : 'pending';
  const page = Math.max(1, Number.parseInt(searchParams.page ?? '1', 10) || 1);

  const [{ rows, total }, counts] = await Promise.all([
    listReviewsAdmin({ status, page, pageSize: PAGE_SIZE }),
    getReviewStatusCounts(),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Reviews</h1>
        <p className="mt-1 text-sm text-ink-muted">Moderate customer product reviews — approve, hide or delete.</p>
      </div>

      <ReviewsTable rows={rows} page={page} pageCount={pageCount} status={status} counts={counts} />
    </div>
  );
}
