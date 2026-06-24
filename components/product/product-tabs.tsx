'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import type { ProductTab } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

function DimensionsDiagram({ locale }: { locale: Locale }) {
  const unit = locale === 'he' ? 'ס״מ' : 'cm';
  return (
    <div className="flex items-end justify-center gap-4 text-xs text-ink-muted">
      <div className="flex h-32 items-center">
        <span className="rotate-180 [writing-mode:vertical-rl]">110 {unit}</span>
      </div>
      <div className="flex flex-col items-center">
        <svg viewBox="0 0 220 140" className="h-32 w-56 text-ink">
          <path d="M10 110 H210 V125 H10 Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 110 V40 Q10 30 20 30 H80 Q90 30 90 40 V60 H210 V110" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M95 70 H205 V100 H95 Z" fill="none" stroke="currentColor" strokeWidth="1" />
        </svg>
        <div className="mt-1">220 {unit}</div>
      </div>
      <div className="self-end pb-5">190 {unit}</div>
    </div>
  );
}

export function ProductTabs({ tabs, locale }: { tabs: ProductTab[]; locale: Locale }) {
  const [activeId, setActiveId] = useState(tabs[0]?.id);
  if (!tabs.length) return null;
  const active = tabs.find((t) => t.id === activeId) ?? tabs[0];

  return (
    <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap gap-x-8 gap-y-2 border-b border-sand-200">
        {tabs.map((t) => {
          const on = t.id === active.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`relative py-3 text-sm font-medium transition ${
                on ? 'text-emerald-700' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {pick(t.label, locale)}
              {on && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-emerald-600" />}
            </button>
          );
        })}
      </div>

      <div className={`grid gap-8 py-8 ${active.showDimensions ? 'md:grid-cols-2' : ''}`}>
        <div>
          {active.body && <p className="text-sm leading-relaxed text-ink-muted">{pick(active.body, locale)}</p>}
          {!!active.bullets?.length && (
            <ul className="mt-4 space-y-2 text-sm text-ink">
              {active.bullets.map((b, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {pick(b, locale)}
                </li>
              ))}
            </ul>
          )}
        </div>
        {active.showDimensions && <DimensionsDiagram locale={locale} />}
      </div>
    </section>
  );
}
