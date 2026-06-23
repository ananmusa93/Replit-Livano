'use client';

import { useState } from 'react';
import { ChevronDown, X, ZoomIn } from 'lucide-react';
import type { ProductTab } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

function TabBody({ tab, locale }: { tab: ProductTab; locale: Locale }) {
  const [zoomSrc, setZoomSrc] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      {tab.kind === 'dimensions' && tab.images && tab.images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {tab.images.map((src, i) => (
            <button
              key={i}
              onClick={() => setZoomSrc(src)}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-sand-200 bg-sand-50"
            >
              <img src={src} alt="" className="h-full w-full object-contain" loading="lazy" />
              <span className="absolute end-2 bottom-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-ink opacity-0 group-hover:opacity-100 transition-opacity">
                <ZoomIn size={13} />
              </span>
            </button>
          ))}
        </div>
      )}
      {tab.content && <p className="text-sm leading-relaxed text-ink-light">{pick(tab.content, locale)}</p>}

      {zoomSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4" onClick={() => setZoomSrc(null)}>
          <button className="absolute end-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink">
            <X size={18} />
          </button>
          <img src={zoomSrc} alt="" className="max-h-[90vh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}

export function ProductTabs({ tabs, locale }: { tabs: ProductTab[]; locale: Locale }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const [openAccordion, setOpenAccordion] = useState<string | null>(tabs[0]?.id ?? null);

  if (tabs.length === 0) return null;

  return (
    <div>
      {/* Desktop: horizontal tabs */}
      <div className="hidden md:block">
        <div className="flex gap-1 border-b border-sand-200">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={`relative px-5 py-3 text-sm font-medium transition-colors ${
                active === tab.id ? 'text-clay' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {pick(tab.title, locale)}
              {active === tab.id && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-clay" />}
            </button>
          ))}
        </div>
        <div className="py-6">
          {tabs.filter((t) => t.id === active).map((tab) => (
            <TabBody key={tab.id} tab={tab} locale={locale} />
          ))}
        </div>
      </div>

      {/* Mobile: accordion */}
      <div className="md:hidden divide-y divide-sand-200 border-y border-sand-200">
        {tabs.map((tab) => {
          const open = openAccordion === tab.id;
          return (
            <div key={tab.id}>
              <button
                onClick={() => setOpenAccordion(open ? null : tab.id)}
                className="flex w-full items-center justify-between py-4 text-sm font-medium text-ink"
              >
                {pick(tab.title, locale)}
                <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <div className="pb-5">{<TabBody tab={tab} locale={locale} />}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
