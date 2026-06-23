'use client';

import { useState } from 'react';
import { Check, BookOpen } from 'lucide-react';
import type { FabricGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { FabricCatalogModal } from './fabric-catalog-modal';

export function GroupFabric({
  group,
  value,
  onChange,
  locale,
}: {
  group: FabricGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
}) {
  const sel = value.kind === 'fabric' ? value : { kind: 'fabric' as const };
  const [modalOpen, setModalOpen] = useState(false);

  // Active catalog: chosen one, or first as default for the swatch preview.
  const activeCatalog = group.catalogs.find((c) => c.id === sel.catalogId) ?? group.catalogs[0];
  const popular = activeCatalog?.colors.filter((c) => c.popular) ?? [];

  const selectCatalog = (catalogId: string) => {
    // switching catalog resets the color
    onChange({ kind: 'fabric', catalogId, colorId: undefined });
  };

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-ink-muted">
        {locale === 'he' ? 'בחר קטלוג בדים' : 'Choose a fabric catalog'}
      </p>
      {/* Catalog chips — rectangular 2-col grid matching live site */}
      <div className="mb-3 grid grid-cols-2 gap-2">
        {group.catalogs.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => selectCatalog(c.id)}
            className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
              c.id === sel.catalogId
                ? 'border-clay bg-clay text-white'
                : 'border-sand-300 text-ink hover:border-clay hover:text-clay'
            }`}
          >
            {pick(c.name, locale)}
          </button>
        ))}
      </div>

      {activeCatalog && (
        <>
          <p className="mb-2.5 text-xs font-medium text-ink-muted">
            {locale === 'he' ? `צבעים פופולריים ב${pick(activeCatalog.name, locale)}` : `Popular colors in ${pick(activeCatalog.name, locale)}`}
          </p>

          {/* Popular color swatches with names */}
          <div className="grid grid-cols-4 gap-3 sm:grid-cols-6">
            {popular.map((color) => {
              const oos = color.status === 'out_of_stock';
              const active = color.id === sel.colorId && activeCatalog.id === sel.catalogId;
              return (
                <button
                  key={color.id}
                  type="button"
                  disabled={oos}
                  onClick={() => onChange({ kind: 'fabric', catalogId: activeCatalog.id, colorId: color.id })}
                  className="flex flex-col items-center gap-1 text-center"
                >
                  <span
                    className={`relative grid h-11 w-11 place-items-center rounded-full border-2 transition-all ${
                      active ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-sand-300'
                    } ${oos ? 'cursor-not-allowed opacity-40' : 'hover:scale-105'}`}
                    style={{ backgroundColor: color.hex }}
                  >
                    {active && <Check size={16} className="text-white drop-shadow" />}
                    {oos && <span className="absolute h-px w-11 rotate-45 bg-ink/50" />}
                  </span>
                  <span className={`text-[11px] leading-tight ${active ? 'font-semibold text-ink' : 'text-ink'}`}>
                    {pick(color.name, locale)}
                  </span>
                  {oos && <span className="text-[9px] text-clay">{locale === 'he' ? 'אזל' : 'Out'}</span>}
                </button>
              );
            })}
          </div>

          {/* View full catalog — full width like the mockup */}
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-sand-300 py-2.5 text-sm font-medium text-ink hover:border-clay hover:text-clay transition-colors"
          >
            <BookOpen size={15} />
            {locale === 'he' ? 'צפה בקטלוג המלא' : 'View full catalog'}
          </button>
        </>
      )}

      {modalOpen && (
        <FabricCatalogModal
          catalogs={group.catalogs}
          initialCatalogId={sel.catalogId ?? group.catalogs[0]?.id}
          selectedColorId={sel.colorId}
          onSelect={(catalogId, colorId) => onChange({ kind: 'fabric', catalogId, colorId })}
          onClose={() => setModalOpen(false)}
          locale={locale}
        />
      )}
    </div>
  );
}
