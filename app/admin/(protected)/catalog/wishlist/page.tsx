import Link from 'next/link';
import { ImageOff, Heart } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';
import { getWishlistProductStats } from '@/lib/server/admin/wishlists';
import { StoreImage } from '@/components/ui/store-image';
import { pick } from '@/lib/utils';

// Auth-gated + always fresh.
export const dynamic = 'force-dynamic';

export default async function WishlistInsightsPage() {
  await requireCapability('customers.view');
  const stats = await getWishlistProductStats();
  const totalSaves = stats.reduce((s, p) => s + p.totalSaves, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Wishlist</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {stats.length} product{stats.length === 1 ? '' : 's'} saved · {totalSaves} total save{totalSaves === 1 ? '' : 's'} — most-wishlisted first.
        </p>
      </div>

      {stats.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-sand-300 bg-white py-16 text-center">
          <Heart size={28} className="text-ink-muted" />
          <p className="text-sm text-ink-muted">No wishlist activity yet.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-sand-200 text-xs uppercase tracking-wide text-ink-muted">
                <th className="px-4 py-3 text-start font-medium">Product</th>
                <th className="px-4 py-3 text-end font-medium">Saves</th>
                <th className="px-4 py-3 text-end font-medium">Customers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {stats.map((p) => (
                <tr key={p.productId} className="hover:bg-sand-50/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/catalog/wishlist/${p.productId}`} className="group flex items-center gap-3">
                      <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
                        {p.imagePath ? (
                          <StoreImage path={p.imagePath} alt="" fill context="thumb" className="object-cover" />
                        ) : (
                          <ImageOff size={15} />
                        )}
                      </span>
                      <span className="font-medium text-ink group-hover:text-clay">
                        {pick(p.productName, 'en') || pick(p.productName, 'he') || '(product)'}
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums text-ink">{p.totalSaves}</td>
                  <td className="px-4 py-3 text-end tabular-nums text-ink-muted">{p.customerCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
