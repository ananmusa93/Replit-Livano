'use client';

import { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import type { FabricCatalog } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

export function FabricCatalogModal({
  catalog,
  selectedColorId,
  onSelect,
  onClose,
  locale,
}: {
  catalog: FabricCatalog;
  selectedColorId?: string;
  onSelect: (catalogId: string, colorId: string) => void;
  onClose: () => void;
  locale: Locale;
}) {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const name = pick(catalog.name, locale);
  const title = locale === 'he' ? `קטלוג ${name}` : `${name} Catalog`;
  const hint = locale === 'he'
    ? 'גלה את מגוון הצבעים המלא. לחץ על דוגמה כדי לבחור אותה.'
    : 'Explore the full range of colors. Click a swatch to select it.';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-ink">{title}</h3>
            <p className="text-sm text-ink-muted">{hint}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-1 text-ink-muted hover:bg-sand-100 hover:text-ink"
            aria-label={locale === 'he' ? 'סגור' : 'Close'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 sm:grid-cols-6">
          {catalog.colors.map((c) => {
            const active = c.id === selectedColorId;
            const oos = c.status === 'out_of_stock';
            return (
              <button
                key={c.id}
                disabled={oos}
                onClick={() => onSelect(catalog.id, c.id)}
                className="group flex flex-col items-center text-center"
              >
                <div
                  className={`relative grid h-16 w-16 place-items-center rounded-full ring-2 ring-offset-2 transition ${
                    active ? 'ring-emerald-600' : 'ring-transparent group-hover:ring-sand-300'
                  } ${oos ? 'cursor-not-allowed opacity-40' : ''}`}
                >
                  <div className="h-14 w-14 rounded-full border border-black/5" style={{ background: c.hex }} />
                  {active && (
                    <span className="absolute -end-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-emerald-600 text-white">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                  {oos && <span className="absolute h-px w-16 rotate-45 bg-ink/40" />}
                </div>
                <p className="mt-2 text-xs font-semibold text-ink">{pick(c.name, locale)}</p>
                <p className="text-xs text-ink-muted">{pick(c.sub, locale)}</p>
                {oos && <p className="text-[10px] text-clay">{locale === 'he' ? 'אזל' : 'Out'}</p>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
