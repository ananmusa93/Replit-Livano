'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useTransition } from 'react';
import { SlidersHorizontal } from 'lucide-react';

const STYLES = ['מודרני', 'קלאסי', 'סקנדינבי', 'מינימליסט', 'יוקרתי', 'עכשווי'];
const STYLES_EN = ['Modern', 'Classic', 'Scandinavian', 'Minimalist', 'Luxury', 'Contemporary'];

interface Props {
  promo: string;
  minPrice: number;
  maxPrice: number;
  isRtl: boolean;
  t: {
    filters: string;
    clearAll: string;
    price: string;
    min: string;
    max: string;
    style: string;
    promotions: string;
    sale: string;
    bestSeller: string;
    newArrival: string;
  };
}

export function FilterSidebar({ promo, minPrice, maxPrice, isRtl, t }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const update = useCallback(
    (updates: Record<string, string>) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(updates).forEach(([k, v]) => {
        if (v) params.set(k, v);
        else params.delete(k);
      });
      params.delete('page');
      startTransition(() => router.push(`${pathname}?${params.toString()}`));
    },
    [pathname, router, searchParams],
  );

  const hasFilters = promo || minPrice > 0 || maxPrice < 99999;

  return (
    <aside className="w-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 font-semibold text-ink">
          <SlidersHorizontal size={16} />
          {t.filters}
        </div>
        {hasFilters && (
          <button
            onClick={() => update({ promo: '', minPrice: '', maxPrice: '' })}
            className="text-xs text-clay hover:underline"
          >
            {t.clearAll}
          </button>
        )}
      </div>

      {/* Promotions */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-ink mb-3">{t.promotions}</h3>
        <div className="space-y-2">
          {[
            { value: 'sale', label: t.sale },
            { value: 'best', label: t.bestSeller },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                checked={promo === opt.value}
                onChange={() => update({ promo: promo === opt.value ? '' : opt.value })}
                className="h-4 w-4 rounded border-sand-300 text-clay accent-clay"
              />
              <span className="text-sm text-ink-muted group-hover:text-ink transition-colors">
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Price range */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-ink mb-3">{t.price}</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder={t.min}
            defaultValue={minPrice > 0 ? minPrice : ''}
            onBlur={(e) => update({ minPrice: e.target.value })}
            className="w-full rounded-lg border border-sand-300 px-3 py-2 text-sm focus:border-clay focus:outline-none"
          />
          <span className="text-ink-muted">–</span>
          <input
            type="number"
            placeholder={t.max}
            defaultValue={maxPrice < 99999 ? maxPrice : ''}
            onBlur={(e) => update({ maxPrice: e.target.value })}
            className="w-full rounded-lg border border-sand-300 px-3 py-2 text-sm focus:border-clay focus:outline-none"
          />
        </div>
      </div>

      {/* Style */}
      <div className="mb-6">
        <h3 className="text-sm font-semibold text-ink mb-3">{t.style}</h3>
        <div className="space-y-2">
          {(isRtl ? STYLES : STYLES_EN).map((style) => (
            <label key={style} className="flex items-center gap-2 cursor-pointer group">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-sand-300 accent-clay"
              />
              <span className="text-sm text-ink-muted group-hover:text-ink transition-colors">
                {style}
              </span>
            </label>
          ))}
        </div>
      </div>
    </aside>
  );
}
