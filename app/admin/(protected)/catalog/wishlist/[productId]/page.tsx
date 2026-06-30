import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Mail, Heart, Users } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { getWishlistForProduct } from '@/lib/server/admin/wishlists';
import { pick } from '@/lib/utils';

export const dynamic = 'force-dynamic';

function fmtDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default async function WishlistProductPage({ params }: { params: { productId: string } }) {
  await requireCapability('customers.view');
  const detail = await getWishlistForProduct(params.productId);
  if (!detail) notFound();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/catalog/wishlist"
          className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
        >
          <ArrowLeft size={15} /> Wishlist
        </Link>
        <h1 className="truncate text-lg font-semibold text-ink">
          {pick(detail.productName, 'en') || pick(detail.productName, 'he') || 'Product'}
        </h1>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-sand-200 bg-white p-4">
          <div className="flex items-center gap-2 text-ink-muted"><Heart size={15} /> <span className="text-xs font-medium uppercase tracking-wide">Total saves</span></div>
          <p className="mt-1 text-xl font-bold text-ink">{detail.totalSaves}</p>
        </div>
        <div className="rounded-2xl border border-sand-200 bg-white p-4">
          <div className="flex items-center gap-2 text-ink-muted"><Users size={15} /> <span className="text-xs font-medium uppercase tracking-wide">Identified</span></div>
          <p className="mt-1 text-xl font-bold text-ink">{detail.customers.length}</p>
        </div>
        <div className="rounded-2xl border border-sand-200 bg-white p-4">
          <div className="flex items-center gap-2 text-ink-muted"><span className="text-xs font-medium uppercase tracking-wide">Anonymous</span></div>
          <p className="mt-1 text-xl font-bold text-ink">{detail.anonymousCount}</p>
        </div>
      </div>

      {/* Identified customers */}
      <section className="rounded-2xl border border-sand-200 bg-white p-5">
        <h2 className="mb-3 text-base font-semibold text-ink">Customers who saved this</h2>
        {detail.customers.length === 0 ? (
          <p className="text-sm text-ink-muted">
            No identified customers yet{detail.anonymousCount > 0 ? ` — ${detail.anonymousCount} anonymous save${detail.anonymousCount === 1 ? '' : 's'}.` : '.'} Customers are linked when they identify (e.g. at checkout).
          </p>
        ) : (
          <ul className="divide-y divide-sand-100">
            {detail.customers.map((c) => (
              <li key={c.customerId}>
                <Link href={`/admin/customers/${c.customerId}`} className="flex items-center justify-between gap-3 py-2.5 hover:text-clay">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{c.name || '—'}</span>
                    <span className="flex items-center gap-1 truncate text-xs text-ink-muted" dir="ltr"><Mail size={11} /> {c.email}</span>
                  </span>
                  <span className="shrink-0 text-xs text-ink-muted">{fmtDate(c.savedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
