'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Heart, ShoppingBag } from 'lucide-react';
import { useLocale } from 'next-intl';
import { Link } from '@/lib/i18n/navigation';
import { useWishlist } from '@/lib/wishlist/context';
import { WishlistItemCard } from '@/components/shopping/wishlist-item-card';
import type { Locale } from '@/lib/i18n/routing';

export default function WishlistPage() {
  const locale = useLocale() as Locale;
  const { items } = useWishlist();
  const isRtl = locale === 'he';

  // Avoid hydration mismatch — wishlist is localStorage-backed
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  return (
    <div className="min-h-screen bg-sand-50 pb-20">
      {/* Header */}
      <div className="border-b border-sand-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Heart size={22} className="text-clay" />
            <h1 className="font-serif text-2xl text-ink sm:text-3xl">
              {isRtl ? 'המועדפים שלי' : 'My Wishlist'}
            </h1>
            {mounted && items.length > 0 && (
              <span className="rounded-full bg-clay/10 px-3 py-0.5 text-sm font-semibold text-clay">
                {items.length}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {!mounted ? (
          /* Loading skeleton */
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-80 animate-pulse rounded-2xl bg-sand-200" />
            ))}
          </div>
        ) : items.length === 0 ? (
          /* Empty state */
          <div className="flex flex-col items-center gap-6 py-24 text-center">
            <div className="grid h-20 w-20 place-items-center rounded-full bg-sand-200 text-clay">
              <Heart size={36} className="fill-clay/20" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl text-ink">
                {isRtl ? 'הרשימה שלך ריקה' : 'Your wishlist is empty'}
              </h2>
              <p className="max-w-sm text-ink-muted">
                {isRtl
                  ? 'שמרו מוצרים שאהבתם לרשימת המועדפים ותחזרו אליהם מתי שתרצו.'
                  : 'Save products you love to your wishlist and come back to them anytime.'}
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
          <div className="space-y-8">
            {/* Tip */}
            <p className="text-sm text-ink-muted">
              {isRtl
                ? `${items.length} פריטים שמורים — העבירו לסל כדי לבצע הזמנה.`
                : `${items.length} saved item${items.length !== 1 ? 's' : ''} — move to cart to order.`}
            </p>

            {/* Grid */}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item) => (
                <WishlistItemCard key={item.wishlistId} item={item} locale={locale} />
              ))}
            </div>

            {/* Continue shopping */}
            <div className="pt-4 text-center">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full border border-sand-300 px-6 py-2.5 text-sm font-medium text-ink transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                {isRtl ? 'המשך בקנייה' : 'Continue Shopping'}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
