'use client';

import { Truck } from 'lucide-react';
import { useCart } from '@/lib/cart/context';
import { formatPrice } from '@/lib/utils';
import { useSiteSettings } from '@/components/providers/settings-provider';
import type { Locale } from '@/lib/i18n/routing';

interface Props {
  locale: Locale;
  /** If provided, replaces the cart subtotal row (useful for checkout). */
  subtotalOverride?: number;
  shipping?: number;
  onProceed?: () => void;
  proceedLabel?: string;
  proceedDisabled?: boolean;
}

export function OrderSummary({
  locale,
  shipping,
  onProceed,
  proceedLabel,
  proceedDisabled = false,
}: Props) {
  const settings = useSiteSettings();
  const FREE_SHIPPING_THRESHOLD = settings.freeShippingThreshold;
  const { subtotal, items } = useCart();
  const isRtl = locale === 'he';

  const hasQuoteItem = items.some((i) => i.priceOnRequest);
  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shippingCost = shipping !== undefined ? shipping : freeShipping ? 0 : settings.shippingFee;
  const total = subtotal + shippingCost;
  const remaining = FREE_SHIPPING_THRESHOLD - subtotal;

  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-5">
      <h2 className="font-serif text-lg text-ink">{isRtl ? 'סיכום הזמנה' : 'Order Summary'}</h2>

      {/* Free-shipping progress */}
      {!freeShipping && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span className="flex items-center gap-1">
              <Truck size={13} />
              {isRtl ? 'משלוח חינם מעל' : 'Free shipping over'} {formatPrice(FREE_SHIPPING_THRESHOLD, locale)}
            </span>
            <span className="font-medium text-ink">
              {isRtl ? `חסר ${formatPrice(remaining, locale)}` : `${formatPrice(remaining, locale)} away`}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand-200">
            <div
              className="h-full rounded-full bg-clay transition-all duration-500"
              style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Line items */}
      <div className="space-y-3 border-t border-sand-200 pt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-muted">{isRtl ? 'סכום ביניים' : 'Subtotal'}</span>
          <span className="font-medium text-ink">{formatPrice(subtotal, locale)}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-muted">{isRtl ? 'משלוח' : 'Shipping'}</span>
          <span className={freeShipping ? 'font-semibold text-emerald-600' : 'font-medium text-ink'}>
            {freeShipping ? (isRtl ? 'חינם' : 'Free') : formatPrice(shippingCost, locale)}
          </span>
        </div>
      </div>

      {/* Total */}
      <div className="flex items-center justify-between rounded-xl bg-sand-50 px-4 py-3">
        <span className="font-bold text-ink">{isRtl ? 'סה״כ' : 'Total'}</span>
        <span className="text-xl font-bold text-clay">{formatPrice(total, locale)}</span>
      </div>

      {/* Price-on-request note — a custom-size item isn't included in the auto total */}
      {hasQuoteItem && (
        <p className="rounded-xl bg-clay/5 px-3 py-2 text-xs text-ink-muted">
          {isRtl
            ? 'הסל כולל פריט במחיר לפי בקשה (מידה מותאמת). הסכום הסופי יימסר לאחר אישור הצוות.'
            : 'Your cart includes a price-on-request item (custom size). The final amount is confirmed by our team.'}
        </p>
      )}

      {/* CTA */}
      {onProceed && (
        <button
          onClick={onProceed}
          disabled={proceedDisabled}
          className="flex w-full items-center justify-center rounded-full bg-clay py-3.5 font-semibold text-white shadow-md transition-all hover:bg-clay-dark active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
        >
          {proceedLabel ?? (isRtl ? 'המשך לתשלום' : 'Proceed to Checkout')}
        </button>
      )}

      {/* Trust note */}
      <p className="text-center text-xs text-ink-muted">
        🔒 {isRtl ? 'תשלום מאובטח ומוצפן' : 'Secure & encrypted payment'}
      </p>
    </div>
  );
}
