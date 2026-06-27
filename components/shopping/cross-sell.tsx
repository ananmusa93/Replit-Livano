import { StoreImage } from '@/components/ui/store-image';
import { Link } from '@/lib/i18n/navigation';
import { pick, formatPrice, salePrice, discountBadge } from '@/lib/utils';
import type { Product } from '@/lib/supabase/types';
import type { Locale } from '@/lib/i18n/routing';

interface Props {
  products: Product[];
  locale: Locale;
  heading?: string;
}

export function CrossSell({ products, locale, heading }: Props) {
  if (!products.length) return null;
  const isRtl = locale === 'he';

  return (
    <div className="space-y-4">
      <h3 className="font-serif text-xl text-ink">
        {heading ?? (isRtl ? 'אולי יעניין אותך גם' : 'You might also like')}
      </h3>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {products.slice(0, 4).map((p) => {
          const price = salePrice(p);
          const onSale = price < p.basePrice;
          const badge = discountBadge(p, locale);
          const name = pick(p.name, locale);
          return (
            <Link
              key={p.id}
              href={`/product/${p.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              <div className="relative aspect-square overflow-hidden bg-sand-100">
                {onSale && badge && (
                  <span className="absolute start-2 top-2 z-10 rounded-full bg-clay px-2 py-0.5 text-xs font-semibold text-white">
                    {badge}
                  </span>
                )}
                <StoreImage
                  path={p.image}
                  alt={name}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-col gap-1 p-3">
                <p className="text-sm font-medium text-ink line-clamp-2 leading-snug">{name}</p>
                <p className="text-sm font-bold text-clay">{formatPrice(price, locale)}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
