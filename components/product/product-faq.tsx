'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';
import { pick, type LocalizedText } from '@/lib/utils';

export function ProductFaq({
  items,
  locale,
}: {
  items: { q: LocalizedText; a: LocalizedText }[];
  locale: Locale;
}) {
  const [open, setOpen] = useState<number | null>(0);
  if (!items.length) return null;

  return (
    <div>
      <h2 className="mb-4 text-xl font-bold text-ink" style={{ fontFamily: 'var(--font-frank)' }}>
        {locale === 'he' ? 'שאלות נפוצות' : 'Frequently asked questions'}
      </h2>
      <div className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
        {items.map((item, i) => {
          const isOpen = open === i;
          return (
            <div key={i}>
              <button
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-3 px-4 py-4 text-start text-sm font-medium text-ink"
              >
                {pick(item.q, locale)}
                <ChevronDown size={16} className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
              </button>
              {isOpen && <p className="px-4 pb-4 text-sm leading-relaxed text-ink-light">{pick(item.a, locale)}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
