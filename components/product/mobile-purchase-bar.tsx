'use client';

import { useEffect, useState } from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice } from '@/lib/utils';

/**
 * Sticky bottom purchase bar (mobile only). Auto-hides while the main purchase
 * section ([data-purchase-section]) is on screen, reappears otherwise.
 */
export function MobilePurchaseBar({
  total,
  quantity,
  setQuantity,
  onAddToCart,
  locale,
}: {
  total: number;
  quantity: number;
  setQuantity: (fn: (q: number) => number) => void;
  onAddToCart: () => void;
  locale: Locale;
}) {
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const el = document.querySelector('[data-purchase-section]');
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => setHidden(entry.isIntersecting),
      { rootMargin: '0px 0px -40% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-sand-200 bg-white/95 backdrop-blur px-4 py-2.5 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] transition-transform duration-300 lg:hidden ${
        hidden ? 'translate-y-full' : 'translate-y-0'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1 rounded-full border border-sand-300 p-0.5">
          <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="grid h-7 w-7 place-items-center rounded-full text-ink">
            <Minus size={13} />
          </button>
          <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
          <button onClick={() => setQuantity((q) => q + 1)} className="grid h-7 w-7 place-items-center rounded-full text-ink">
            <Plus size={13} />
          </button>
        </div>
        <span className="text-base font-bold text-ink">{formatPrice(total, locale)}</span>
        <button
          onClick={onAddToCart}
          className="ms-auto flex items-center gap-2 rounded-full bg-clay px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ShoppingBag size={16} />
          {locale === 'he' ? 'הוסף לסל' : 'Add to cart'}
        </button>
      </div>
    </div>
  );
}
