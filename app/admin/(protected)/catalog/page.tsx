import Link from 'next/link';
import { Package, FolderTree, Layers, SlidersHorizontal, Star, Heart, ChevronLeft } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';

// Auth-gated: run the guard on every request.
export const dynamic = 'force-dynamic';

/**
 * Catalog hub — entry point to the catalog editors. Products is live (Slice 6);
 * categories and collections follow in the next sub-slices.
 */

const ITEMS: { title: string; desc: string; href?: string; Icon: typeof Package }[] = [
  { title: 'Products', desc: 'Create and edit products, images, pricing and configurator.', href: '/admin/catalog/products', Icon: Package },
  { title: 'Categories', desc: 'Organize the catalog into rooms, item types and brands.', href: '/admin/catalog/categories', Icon: FolderTree },
  { title: 'Collections', desc: 'Curated groupings featured across the storefront.', href: '/admin/catalog/collections', Icon: Layers },
  { title: 'Configurator', desc: 'Fabric catalogs, size engines and add-ons — the global option libraries.', href: '/admin/catalog/configurator', Icon: SlidersHorizontal },
  { title: 'Reviews', desc: 'Moderate customer product reviews — approve, hide or delete.', href: '/admin/catalog/reviews', Icon: Star },
  { title: 'Wishlist', desc: 'Most-wishlisted products and the customers who saved them.', href: '/admin/catalog/wishlist', Icon: Heart },
];

export default async function CatalogHub() {
  await requireCapability('catalog.view');

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Catalog</h1>
        <p className="mt-1 text-sm text-ink-muted">Manage products, categories and collections.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => {
          const card = (
            <div
              className={
                'h-full rounded-xl border border-sand-300 bg-white p-5 shadow-sm transition-colors ' +
                (item.href ? 'hover:border-clay' : 'opacity-70')
              }
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-sand-200 text-ink">
                  <item.Icon size={20} />
                </span>
                {item.href ? (
                  <ChevronLeft size={18} className="rotate-180 text-ink-muted" />
                ) : (
                  <span className="rounded-full bg-sand-200 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                    Soon
                  </span>
                )}
              </div>
              <h2 className="text-base font-semibold text-ink">{item.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
            </div>
          );
          return item.href ? (
            <Link
              key={item.title}
              href={item.href}
              prefetch
              className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
            >
              {card}
            </Link>
          ) : (
            <div key={item.title}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
