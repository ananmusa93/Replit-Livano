'use client';

import Image from 'next/image';
import { Minus, Plus, Trash2, Pencil } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { useCart } from '@/lib/cart/context';
import { pick, formatPrice } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import type { CartItem } from '@/lib/cart/types';
import type { Locale } from '@/lib/i18n/routing';

interface Props {
  item: CartItem;
  locale: Locale;
}

export function CartItemRow({ item, locale }: Props) {
  const { updateQuantity, removeItem } = useCart();
  const isRtl = locale === 'he';
  const lineTotal = item.unitPrice * item.quantity;
  const configText = item.configSummary ? pick(item.configSummary, locale) : '';

  return (
    <div className="flex gap-4 rounded-2xl border border-sand-200 bg-white p-4 transition-shadow hover:shadow-sm sm:gap-5 sm:p-5">
      {/* Image */}
      <Link href={`/product/${item.productSlug}`} className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 rounded-xl">
        <div className="relative h-24 w-24 overflow-hidden rounded-xl bg-sand-100 sm:h-28 sm:w-28">
          <Image
            src={imageUrl(item.image)}
            alt={pick(item.name, locale)}
            fill
            sizes="112px"
            className="object-cover"
          />
        </div>
      </Link>

      {/* Details */}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/product/${item.productSlug}`}
            className="min-w-0 font-semibold text-ink hover:text-clay transition-colors line-clamp-2"
          >
            {pick(item.name, locale)}
          </Link>
          <button
            onClick={() => removeItem(item.cartId)}
            aria-label={isRtl ? 'הסר מוצר' : 'Remove item'}
            className="shrink-0 rounded-full p-1.5 text-ink-muted transition-colors hover:bg-red-50 hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            <Trash2 size={16} />
          </button>
        </div>

        {/* Config summary */}
        {configText && (
          <p className="text-xs text-ink-muted line-clamp-2">{configText}</p>
        )}

        {/* Edit link */}
        <Link
          href={`/product/${item.productSlug}`}
          className="flex w-fit items-center gap-1 text-xs text-clay hover:text-clay-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay rounded"
        >
          <Pencil size={11} />
          {isRtl ? 'ערוך תצורה' : 'Edit configuration'}
        </Link>

        {/* Price + qty controls */}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
          {/* Qty stepper */}
          <div className="flex items-center gap-1 rounded-full border border-sand-300 bg-sand-50 px-1 py-0.5">
            <button
              onClick={() => updateQuantity(item.cartId, item.quantity - 1)}
              disabled={item.quantity <= 1}
              aria-label={isRtl ? 'הפחת כמות' : 'Decrease quantity'}
              className="grid h-7 w-7 place-items-center rounded-full text-ink transition-colors hover:bg-sand-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
            >
              <Minus size={13} />
            </button>
            <span className="w-6 text-center text-sm font-semibold tabular-nums text-ink">
              {item.quantity}
            </span>
            <button
              onClick={() => updateQuantity(item.cartId, item.quantity + 1)}
              aria-label={isRtl ? 'הוסף כמות' : 'Increase quantity'}
              className="grid h-7 w-7 place-items-center rounded-full text-ink transition-colors hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
            >
              <Plus size={13} />
            </button>
          </div>

          {/* Price */}
          <div className="text-end">
            {item.priceOnRequest ? (
              <p className="text-sm font-semibold text-clay">
                {isRtl ? 'מחיר לפי בקשה' : 'Price on request'}
              </p>
            ) : (
              <>
                <p className="text-base font-bold text-clay">{formatPrice(lineTotal, locale)}</p>
                {item.quantity > 1 && (
                  <p className="text-xs text-ink-muted">
                    {formatPrice(item.unitPrice, locale)} {isRtl ? 'ליחידה' : 'each'}
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
