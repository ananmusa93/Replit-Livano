'use client';

import { Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { StoreImage } from '@/components/ui/store-image';
import { useCart } from '@/lib/cart/context';
import { useWishlist } from '@/lib/wishlist/context';
import { pick, formatPrice, discountBadge } from '@/lib/utils';
import type { WishlistItem } from '@/lib/cart/types';
import type { Locale } from '@/lib/i18n/routing';
import { toast } from 'sonner';

interface Props {
  item: WishlistItem;
  locale: Locale;
}

export function WishlistItemCard({ item, locale }: Props) {
  const { removeItem } = useWishlist();
  const { addItem: addToCart } = useCart();
  const isRtl = locale === 'he';

  const priceOnRequest = !!item.priceOnRequest;
  // unitPrice is the discounted per-unit price; listUnit is the pre-discount original.
  const displayPrice = item.unitPrice;
  const originalPrice = item.listUnit ?? item.basePrice;
  // Derive "on sale" from the actual price delta (works for both discount types),
  // and label it with the type-aware badge ("-25%" / "-₪500").
  const isOnSale = !priceOnRequest && originalPrice > displayPrice;
  const saleBadge = discountBadge(item, locale);
  const configText = item.configSummary ? pick(item.configSummary, locale) : '';

  const handleMoveToCart = () => {
    addToCart({
      productId: item.productId,
      productSlug: item.productSlug,
      name: item.name,
      image: item.image,
      basePrice: item.basePrice,
      discountType: item.discountType,
      discountValue: item.discountValue,
      discountPct: item.discountPct,
      quantity: 1,
      unitPrice: item.unitPrice,
      priceOnRequest: item.priceOnRequest,
      configSummary: item.configSummary ?? { he: '', en: '' },
      selections: item.selections ?? {},
    });
    removeItem(item.wishlistId);
    toast.success(isRtl ? 'הועבר לסל הקנייה' : 'Moved to cart', {
      description: isRtl ? pick(item.name, locale) : pick(item.name, locale),
    });
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md">
      {/* Remove button */}
      <button
        onClick={() => removeItem(item.wishlistId)}
        aria-label={isRtl ? 'הסר ממועדפים' : 'Remove from wishlist'}
        className="absolute end-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-red-400 shadow-sm backdrop-blur-sm transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
      >
        <Heart size={15} className="fill-red-400" />
      </button>

      {/* Sale badge */}
      {isOnSale && saleBadge && (
        <span className="absolute start-3 top-3 z-10 rounded-full bg-clay px-2.5 py-0.5 text-xs font-semibold text-white">
          {saleBadge}
        </span>
      )}

      {/* Image */}
      <Link href={`/product/${item.productSlug}`} className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-inset">
        <div className="relative aspect-[4/3] overflow-hidden bg-sand-100">
          <StoreImage
            path={item.image}
            alt={pick(item.name, locale)}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      </Link>

      {/* Info */}
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link href={`/product/${item.productSlug}`} className="font-semibold text-ink hover:text-clay transition-colors line-clamp-2 leading-snug">
          {pick(item.name, locale)}
        </Link>

        {configText && (
          <p className="text-xs text-ink-muted line-clamp-2">{configText}</p>
        )}

        {/* Price */}
        <div className="flex items-center gap-2">
          {priceOnRequest ? (
            <span className="text-base font-semibold text-clay">
              {isRtl ? 'מחיר לפי בקשה' : 'Price on request'}
            </span>
          ) : (
            <>
              <span className="text-lg font-bold text-clay">{formatPrice(displayPrice, locale)}</span>
              {isOnSale && (
                <span className="text-sm text-ink-muted line-through">{formatPrice(originalPrice, locale)}</span>
              )}
            </>
          )}
        </div>

        {/* Actions */}
        <div className="mt-auto flex flex-col gap-2">
          <button
            onClick={handleMoveToCart}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-clay py-2.5 text-sm font-semibold text-white transition-all hover:bg-clay-dark active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            <ShoppingCart size={15} />
            {isRtl ? 'העבר לסל' : 'Move to Cart'}
          </button>
          <Link
            href={`/product/${item.productSlug}`}
            className="flex w-full items-center justify-center rounded-full border border-sand-300 py-2.5 text-sm font-medium text-ink transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {isRtl ? 'צפה במוצר' : 'View Product'}
          </Link>
        </div>
      </div>
    </div>
  );
}
