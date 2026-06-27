import Link from 'next/link';
import { Plus } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { listBlogPosts } from '@/lib/server/admin/blog';
import { BlogTable } from '@/components/admin/blog-table';

// Auth-gated + always fresh (reflects edits immediately).
export const dynamic = 'force-dynamic';

const LIST_LIMIT = 300;

export default async function BlogListPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string };
}) {
  const { profile } = await requireCapability('content.manage');
  const canManage = hasCapability(profile.role, 'content.manage');

  const q = searchParams.q?.trim() || '';
  const status =
    searchParams.status === 'draft' || searchParams.status === 'published' || searchParams.status === 'archived'
      ? searchParams.status
      : '';
  const rows = await listBlogPosts({ q, status, limit: LIST_LIMIT });
  const truncated = rows.length >= LIST_LIMIT;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Blog</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {rows.length} post{rows.length === 1 ? '' : 's'}
          </p>
        </div>
        {canManage && (
          <Link
            href="/admin/website/blog/new"
            prefetch
            className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            <Plus size={15} /> New post
          </Link>
        )}
      </div>

      {truncated && (
        <div role="status" className="rounded-lg bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          Showing the {LIST_LIMIT} most recent posts. Use search or the status filter to narrow down older posts.
        </div>
      )}

      <BlogTable rows={rows} q={q} status={status} canManage={canManage} />
    </div>
  );
}
