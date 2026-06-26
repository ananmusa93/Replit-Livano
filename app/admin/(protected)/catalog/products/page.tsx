import Link from 'next/link';
import { Plus, Search, ImageOff, Star, Sparkles } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { hasCapability } from '@/lib/config/permissions';
import { listProductsAdmin } from '@/lib/server/admin/products';
import { imageUrl } from '@/lib/storage';
import { pick } from '@/lib/utils';

// Auth-gated + always fresh (reflects edits immediately).
export const dynamic = 'force-dynamic';

function StatusBadge({ status }: { status: string }) {
  const published = status === 'published';
  return (
    <span
      className={
        'inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ' +
        (published ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')
      }
    >
      {published ? 'Published' : 'Draft'}
    </span>
  );
}

export default async function ProductsListPage({
  searchParams,
}: {
  searchParams: { q?: string; status?: string };
}) {
  const { profile } = await requireCapability('catalog.view');
  const canManage = hasCapability(profile.role, 'catalog.manage');

  const q = searchParams.q?.trim() || '';
  const status = searchParams.status === 'draft' || searchParams.status === 'published' ? searchParams.status : '';
  const products = await listProductsAdmin({ q, status });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Products</h1>
          <p className="mt-1 text-sm text-ink-muted">{products.length} product{products.length === 1 ? '' : 's'}</p>
        </div>
        {canManage && (
          <Link
            href="/admin/catalog/products/new"
            prefetch
            className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            <Plus size={15} /> New product
          </Link>
        )}
      </div>

      {/* Search + filter (server form, no client JS) */}
      <form method="get" className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search by name…"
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
        </select>
        <button
          type="submit"
          className="rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
        >
          Filter
        </button>
      </form>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sand-300 bg-white py-16 text-center">
          <p className="text-sm text-ink-muted">
            {q || status ? 'No products match your filters.' : 'No products yet.'}
          </p>
          {canManage && !q && !status && (
            <Link
              href="/admin/catalog/products/new"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-clay hover:text-clay-dark"
            >
              <Plus size={15} /> Create your first product
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-sand-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-sand-200 text-start text-xs uppercase tracking-wide text-ink-muted">
                <th className="px-4 py-3 text-start font-medium">Product</th>
                <th className="px-4 py-3 text-start font-medium">Price</th>
                <th className="px-4 py-3 text-start font-medium">Status</th>
                <th className="px-4 py-3 text-start font-medium">Flags</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} className="border-b border-sand-100 last:border-0 hover:bg-sand-50">
                  <td className="px-4 py-3">
                    <Link href={`/admin/catalog/products/${p.id}`} prefetch className="flex items-center gap-3 group">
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
                        <span className="block truncate text-xs text-ink-muted" dir="ltr">/{p.slug}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-ink" dir="ltr">
                    ₪{p.basePrice.toLocaleString()}
                    {p.discountPct ? <span className="ms-1 text-xs text-emerald-600">-{p.discountPct}%</span> : null}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2 text-ink-muted">
                      {p.isFeatured && (
                        <span title="Featured" className="inline-flex items-center gap-0.5 text-xs">
                          <Sparkles size={13} className="text-clay" />
                        </span>
                      )}
                      {p.isBestSeller && (
                        <span title="Best seller" className="inline-flex items-center gap-0.5 text-xs">
                          <Star size={13} className="text-amber-500" />
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
