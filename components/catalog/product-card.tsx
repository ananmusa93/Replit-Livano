import { Heart } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Rating } from '@/components/ui/rating';
import { StoreImage } from '@/components/ui/store-image';
import { cn, discountBadge, formatPrice, pick, salePrice, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';
import type { Product } from '@/lib/supabase/types';

export function ProductCard({
  product,
  locale,
  labels,
}: {
  product: Product;
  locale: Locale;
  labels: { addToCart: string; off: string };
}) {
  const name = pick(product.name as LocalizedText, locale);
  const final = salePrice(product);
  const onSale = final < product.basePrice;
  const badge = discountBadge(product, locale);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-sand-300 bg-white transition-all duration-300 hover:-translate-y-1 hover:border-clay/30 hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-sand-100">
        <Link
          href={`/product/${product.slug}`}
          aria-label={name}
          className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay"
        >
          <StoreImage
            path={product.image}
            alt={name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        {onSale && badge && (
          <span className="absolute end-3 top-3 rounded-full bg-clay px-2.5 py-1 text-xs font-semibold text-white">
            {badge}
          </span>
        )}
        <button
          type="button"
          aria-label={labels.addToCart}
          className="absolute start-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm transition-all duration-200 hover:scale-110 hover:text-clay active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
        >
          <Heart size={16} />
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 text-center">
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-1 rounded font-medium text-ink transition-colors hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
        >
          {name}
        </Link>
        <Rating value={product.rating} count={product.reviewCount} className="justify-center" />
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className={cn('font-semibold', onSale ? 'text-clay' : 'text-ink')}>
            {formatPrice(final, locale)}
          </span>
          {onSale && (
            <span className="text-sm text-ink-muted line-through">
              {formatPrice(product.basePrice, locale)}
            </span>
          )}
        </div>
        <button
          type="button"
          className="mt-auto w-full rounded-full bg-clay px-4 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:bg-clay-dark hover:shadow-md hover:shadow-clay/20 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
        >
          {labels.addToCart}
        </button>
      </div>
    </div>
  );
}
