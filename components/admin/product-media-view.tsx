import Link from 'next/link';
import { Pencil, ImageOff } from 'lucide-react';
import { StoreImage } from '@/components/ui/store-image';
import { pick } from '@/lib/utils';
import type { ProductMedia } from '@/lib/server/admin/product-media';

/**
 * A single product's photo set (main + gallery) inside the Media Library, with a
 * clear route back to the product editor to modify them. Every thumbnail also links
 * to the editor, so any photo is one click from being changed.
 */
export function ProductMediaView({ media }: { media: ProductMedia }) {
  const name = pick(media.name, 'en') || pick(media.name, 'he') || 'Product';

  return (
    <section className="rounded-2xl border border-sand-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-ink">{name}</h2>
          <p className="text-xs text-ink-muted">
            {media.sku ? `SKU: ${media.sku} · ` : ''}
            {media.images.length} photo{media.images.length === 1 ? '' : 's'}
          </p>
        </div>
        <Link
          href={media.editHref}
          prefetch
          className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
        >
          <Pencil size={15} /> Edit product images
        </Link>
      </div>

      {media.images.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-12 text-center text-ink-muted">
          <ImageOff size={28} />
          <p className="text-sm">This product has no photos yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {media.images.map((path, i) => (
            <Link
              key={`${path}-${i}`}
              href={media.editHref}
              prefetch
              title="Edit product images"
              className="group relative aspect-square overflow-hidden rounded-lg border border-sand-200 bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
            >
              <StoreImage path={path} alt={`${name} photo ${i + 1}`} fill context="thumb" className="object-cover transition-transform group-hover:scale-105" />
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
