'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqCategory } from '@/lib/data/pages';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

export function FaqAccordion({ categories, locale }: { categories: FaqCategory[]; locale: Locale }) {
  const [cat, setCat] = useState<string>('all');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const toggle = (k: string) => setOpen((p) => ({ ...p, [k]: !p[k] }));

  const shown = cat === 'all' ? categories : categories.filter((c) => c.id === cat);
  const pill = (active: boolean) =>
    `rounded-full border px-4 py-1.5 text-sm font-medium transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-1 ${
      active ? 'border-clay bg-clay text-white shadow-sm' : 'border-sand-300 bg-white text-ink hover:border-clay/40 hover:bg-sand-100'
    }`;

  return (
    <div>
      {/* Category filter */}
      <div className="mb-8 flex flex-wrap gap-2">
        <button type="button" onClick={() => setCat('all')} className={pill(cat === 'all')}>
          {locale === 'he' ? 'הכל' : 'All'}
        </button>
        {categories.map((c) => (
          <button key={c.id} type="button" onClick={() => setCat(c.id)} className={pill(cat === c.id)}>
            {pick(c.name, locale)}
          </button>
        ))}
      </div>

      <div className="space-y-8">
        {shown.map((c) => (
          <div key={c.id}>
            <h2 className="mb-3 font-serif text-xl text-ink">{pick(c.name, locale)}</h2>
            <div className="divide-y divide-sand-200 overflow-hidden rounded-2xl border border-sand-200 bg-white">
              {c.items.map((it, i) => {
                const k = `${c.id}:${i}`;
                const isOpen = !!open[k];
                return (
                  <div key={k}>
                    <button
                      type="button"
                      onClick={() => toggle(k)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start transition-colors hover:bg-sand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay"
                    >
                      <span className="font-medium text-ink">{pick(it.q, locale)}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm leading-relaxed text-ink-muted">{pick(it.a, locale)}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
