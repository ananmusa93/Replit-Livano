'use client';

import { useEffect, useState } from 'react';
import { ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Link } from '@/lib/i18n/navigation';
import { useCart } from '@/lib/cart/context';
import { CartItemRow } from '@/components/shopping/cart-item-row';
import { OrderSummary } from '@/components/shopping/order-summary';
import { TrustStrip } from '@/components/shopping/trust-strip';
import { CrossSell } from '@/components/shopping/cross-sell';
import type { Locale } from '@/lib/i18n/routing';
import type { Product } from '@/lib/supabase/types';

/**
 * Cart screen (client — depends on cart context state).
 * Cross-sell products are fetched server-side and passed in as a prop, so the
 * "you might also like" strip reads from the catalog source of truth (Postgres)
 * instead of importing the in-repo seed directly.
 */
export function CartView({ crossSell }: { crossSell: Product[] }) {
  const locale = useLocale() as Locale;
  const { items } = useCart();
  const router = useRouter();
  const isRtl = locale === 'he';

  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  const handleProceed = () => {
    // next/navigation router needs the locale prefix manually (unlike the i18n <Link>).
    router.push(locale === 'he' ? '/checkout' : '/en/checkout');
  };

  return (
    <div className="min-h-screen bg-sand-50 pb-20">
      {/* Page header */}
      <div className="border-b border-sand-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <ShoppingBag size={22} className="text-clay" />
            <h1 className="font-serif text-2xl text-ink sm:text-3xl">
              {isRtl ? 'סל הקנייה שלי' : 'My Cart'}
            </h1>
            {mounted && items.length > 0 && (
              <span className="rounded-full bg-clay/10 px-3 py-0.5 text-sm font-semibold text-clay">
                {items.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {!mounted ? (
          <div className="space-y-4">
            {[1, 2].map((n) => <div key={n} className="h-36 animate-pulse rounded-2xl bg-sand-200" />)}
          </div>
        ) : items.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center gap-6 py-24 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-sand-200 text-clay">
              <ShoppingBag size={36} />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl text-ink">{isRtl ? 'הסל שלך ריק' : 'Your cart is empty'}</h2>
              <p className="max-w-sm text-ink-muted">
                {isRtl
                  ? 'גלו את הקולקציה שלנו והוסיפו מוצרים לסל.'
                  : 'Explore our collection and add products to your cart.'}
              </p>
            </div>
            <Link
              href="/shop"
              className="flex items-center gap-2 rounded-full bg-clay px-8 py-3 font-semibold text-white shadow-md transition-all hover:bg-clay-dark active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              <ShoppingBag size={18} />
              {isRtl ? 'גלו את הקולקציה' : 'Explore the Collection'}
            </Link>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            {/* Left: items */}
            <div className="space-y-5">
              {/* Back link */}
              <Link
                href="/shop"
                className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-clay transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay rounded"
              >
                {isRtl ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
                {isRtl ? 'המשך בקנייה' : 'Continue shopping'}
              </Link>

              {/* Cart items */}
              {items.map((item) => (
                <CartItemRow key={item.cartId} item={item} locale={locale} />
              ))}

              {/* Cross-sell (DB-sourced) */}
              <div className="pt-4">
                <CrossSell
                  products={crossSell}
                  locale={locale}
                />
              </div>
            </div>

            {/* Right: sticky summary */}
            <div className="lg:sticky lg:top-24 lg:self-start">
              <OrderSummary
                locale={locale}
                onProceed={handleProceed}
                proceedLabel={isRtl ? 'המשך לתשלום' : 'Proceed to Checkout'}
              />
            </div>
          </div>
        )}

        {/* Trust strip — always show below */}
        {mounted && (
          <div className="mt-12">
            <TrustStrip locale={locale} />
          </div>
        )}
      </div>
    </div>
  );
}
