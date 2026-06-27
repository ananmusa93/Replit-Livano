import Link from 'next/link';
import { ExternalLink, Pencil, ImageOff, Sparkles } from 'lucide-react';
import { StoreImage } from '@/components/ui/store-image';
import { pick, salePrice, discountBadge, formatPrice } from '@/lib/utils';
import type { AssignedProduct } from '@/lib/server/admin/products';

/**
 * Read-only "Related Products" management panel for the Category / Collection
 * editors. Shows every product currently assigned to the entity (image, name,
 * status, price, featured) with Open / Preview actions. The Product Editor remains
 * the single source of truth for the relationship — this is for visibility, so it
 * has no relationship editing. Pure presentational (safe in the client editor tree).
 */

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    published: 'bg-emerald-50 text-emerald-700',
    draft: 'bg-amber-50 text-amber-700',
    archived: 'bg-slate-100 text-slate-500',
  };
  const label = status === 'published' ? 'Published' : status === 'archived' ? 'Archived' : 'Draft';
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${map[status] ?? map.draft}`}>
      {label}
    </span>
  );
}

export function RelatedProductsPanel({ products }: { products: AssignedProduct[] }) {
  if (products.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-sand-300 bg-white px-5 py-10 text-center text-sm text-ink-muted">
        No products are assigned here yet. Assign products from the Product editor (Organization tab).
      </p>
    );
  }

  const iconBtn =
    'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand-300 text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay';

  return (
    <div className="overflow-x-auto rounded-2xl border border-sand-200 bg-white">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-sand-200 text-xs uppercase tracking-wide text-ink-muted">
            <th className="px-4 py-3 text-start font-medium">Product</th>
            <th className="px-4 py-3 text-start font-medium">Status</th>
            <th className="px-4 py-3 text-start font-medium">Price</th>
            <th className="px-4 py-3 text-center font-medium">Featured</th>
            <th className="px-4 py-3 text-end font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const final = salePrice(p);
            const onSale = final < p.basePrice;
            const badge = discountBadge(p, 'en');
            return (
              <tr key={p.id} className="border-b border-sand-100 last:border-0 hover:bg-sand-50">
                <td className="px-4 py-3">
                  <Link href={`/admin/catalog/products/${p.id}`} className="group flex items-center gap-3">
                    <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-sand-200 bg-sand-100 text-ink-muted">
                      {p.imagePath ? (
                        <StoreImage path={p.imagePath} alt="" fill context="thumb" className="object-cover" />
                      ) : (
                        <ImageOff size={15} />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink group-hover:text-clay">
                        {pick(p.name, 'en') || '(untitled)'}
                      </span>
                      <span className="block truncate text-xs text-ink-muted" dir="ltr">/{p.slug}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                <td className="px-4 py-3">
                  <span dir="ltr" className="whitespace-nowrap text-ink">
                    {formatPrice(final, 'en')}
                    {onSale && badge ? <span className="ms-1 text-xs text-emerald-600">{badge}</span> : null}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  {p.isFeatured ? (
                    <Sparkles size={14} className="mx-auto text-clay" aria-label="Featured" />
                  ) : (
                    <span className="text-xs text-sand-400">—</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    {p.status === 'published' && (
                      <Link
                        href={`/product/${p.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Preview on the storefront"
                        className={iconBtn}
                      >
                        <ExternalLink size={15} />
                      </Link>
                    )}
                    <Link href={`/admin/catalog/products/${p.id}`} title="Open product" className={iconBtn}>
                      <Pencil size={15} />
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
