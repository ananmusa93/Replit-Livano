'use client';

import { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Link } from '@/lib/i18n/navigation';
import { useCart } from '@/lib/cart/context';
import { CheckoutForm } from '@/components/shopping/checkout-form';
import { TrustStrip } from '@/components/shopping/trust-strip';
import { formatPrice } from '@/lib/utils';
import { useSiteSettings } from '@/components/providers/settings-provider';
import type { Locale } from '@/lib/i18n/routing';

export default function CheckoutPage() {
  const locale = useLocale() as Locale;
  const { items, subtotal, isHydrated } = useCart();
  const settings = useSiteSettings();
  const router = useRouter();
  const isRtl = locale === 'he';
  const freeShipping = subtotal >= settings.freeShippingThreshold;
  const shippingCost = freeShipping ? 0 : settings.shippingFee;
  const total = subtotal + shippingCost;

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Redirect to cart only after cart has hydrated from localStorage and is still empty
  useEffect(() => {
    if (isHydrated && items.length === 0) {
      router.replace(locale === 'he' ? '/cart' : '/en/cart');
    }
  }, [isHydrated, items.length, router, locale]);

  return (
    <div className="min-h-screen bg-sand-50 pb-20">
      {/* Header */}
      <div className="border-b border-sand-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h1 className="font-serif text-xl text-ink sm:text-2xl">
              {isRtl ? 'השלמת הזמנה' : 'Checkout'}
            </h1>
            {/* Step indicator */}
            <div className="hidden items-center gap-2 text-sm sm:flex">
              <Link href="/cart" className="text-ink-muted hover:text-clay transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay rounded">
                {isRtl ? 'סל' : 'Cart'}
              </Link>
              <span className="text-sand-400">›</span>
              <span className="font-semibold text-clay">{isRtl ? 'תשלום' : 'Checkout'}</span>
              <span className="text-sand-400">›</span>
              <span className="text-ink-muted">{isRtl ? 'אישור' : 'Confirmation'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {!mounted ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-48 animate-pulse rounded-2xl bg-sand-200" />)}
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            {/* Left: checkout form */}
            <CheckoutForm locale={locale} />

            {/* Right: sticky summary panel */}
            <div className="lg:sticky lg:top-24 lg:self-start space-y-4">
              <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm space-y-4">
                <h2 className="font-serif text-lg text-ink">{isRtl ? 'סיכום הזמנה' : 'Order Summary'}</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-ink-muted">
                    <span>{isRtl ? `${items.reduce((s, i) => s + i.quantity, 0)} פריטים` : `${items.reduce((s, i) => s + i.quantity, 0)} items`}</span>
                    <span>{formatPrice(subtotal, locale)}</span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>{isRtl ? 'משלוח' : 'Shipping'}</span>
                    <span className={freeShipping ? 'text-emerald-600 font-medium' : ''}>
                      {freeShipping ? (isRtl ? 'חינם' : 'Free') : formatPrice(shippingCost, locale)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-sand-200 pt-2 font-bold text-ink">
                    <span>{isRtl ? 'סה״כ' : 'Total'}</span>
                    <span className="text-clay">{formatPrice(total, locale)}</span>
                  </div>
                </div>
              </div>

              {/* Trust strip compact */}
              <div className="space-y-2">
                {[
                  { icon: '🔒', text: { he: 'תשלום מאובטח בהצפנת SSL', en: 'SSL-encrypted secure payment' } },
                  { icon: '🏆', text: { he: 'אחריות יצרן לשנתיים', en: '2-year manufacturer warranty' } },
                  { icon: '🔄', text: { he: 'החזרה תוך 14 יום לפריטים רגילים', en: '14-day return on standard items' } },
                  { icon: '📞', text: { he: 'תמיכה ראשון–שישי 9–18', en: 'Support Sun–Fri 9am–6pm' } },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-2 rounded-xl bg-sand-50 px-3 py-2 text-xs text-ink-muted">
                    <span>{item.icon}</span>
                    <span>{isRtl ? item.text.he : item.text.en}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
