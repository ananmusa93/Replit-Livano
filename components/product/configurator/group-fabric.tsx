'use client';

import { useState } from 'react';
import { Check, BookOpen } from 'lucide-react';
import type { FabricGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { GroupHeading } from './group-heading';
import { FabricCatalogModal } from './fabric-catalog-modal';

export function GroupFabric({
  group,
  value,
  onChange,
  locale,
  step,
}: {
  group: FabricGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  step: number;
}) {
  const sel = value.kind === 'fabric' ? value : { kind: 'fabric' as const };
  const [modalOpen, setModalOpen] = useState(false);

  // Active catalog: chosen one, or first as default for the swatch preview.
  const activeCatalog = group.catalogs.find((c) => c.id === sel.catalogId) ?? group.catalogs[0];
  const popular = activeCatalog?.colors.filter((c) => c.popular) ?? [];
  const complete = !!sel.catalogId && !!sel.colorId;
  const selectedColor = activeCatalog?.colors.find((c) => c.id === sel.colorId);

  const selectCatalog = (catalogId: string) => {
    // switching catalog resets the color
    onChange({ kind: 'fabric', catalogId, colorId: undefined });
  };

  return (
    <div>
      <GroupHeading step={step} title={pick(group.title, locale)} required={group.required} complete={complete} />

      {/* Catalog chips */}
      <div className="mb-3 flex flex-wrap gap-2">
        {group.catalogs.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => selectCatalog(c.id)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              c.id === sel.catalogId
                ? 'border-clay bg-clay text-white'
                : 'border-sand-300 text-ink hover:border-clay'
            }`}
          >
            {pick(c.name, locale)}
          </button>
        ))}
      </div>

      {activeCatalog && (
        <>
          {/* Popular color swatches */}
          <div className="flex flex-wrap items-center gap-2.5">
            {popular.map((color) => {
              const oos = color.status === 'out_of_stock';
              const active = color.id === sel.colorId && activeCatalog.id === sel.catalogId;
              return (
                <button
                  key={color.id}
                  type="button"
                  disabled={oos}
                  title={`${pick(color.name, locale)} · ${color.code}${oos ? ` (${locale === 'he' ? 'אזל' : 'Out of stock'})` : ''}`}
                  onClick={() => onChange({ kind: 'fabric', catalogId: activeCatalog.id, colorId: color.id })}
                  className={`relative grid h-9 w-9 place-items-center rounded-full border-2 transition-all ${
                    active ? 'border-clay ring-2 ring-clay/30' : 'border-sand-300'
                  } ${oos ? 'cursor-not-allowed opacity-40' : 'hover:scale-105'}`}
                  style={{ backgroundColor: color.hex }}
                >
                  {active && <Check size={15} className="text-white drop-shadow" />}
                  {oos && <span className="absolute h-px w-9 rotate-45 bg-ink/50" />}
                </button>
              );
            })}

            {/* View full catalog */}
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-sand-300 px-3 py-1.5 text-xs font-medium text-ink hover:border-clay hover:text-clay transition-colors"
            >
              <BookOpen size={13} />
              {locale === 'he' ? 'צפה בקטלוג המלא' : 'View full catalog'}
            </button>
          </div>

          {/* Selected readout */}
          {selectedColor && (
            <p className="mt-2 text-xs text-ink-muted">
              {locale === 'he' ? 'נבחר' : 'Selected'}:{' '}
              <span className="font-medium text-ink">
                {pick(activeCatalog.name, locale)} · {pick(selectedColor.name, locale)} ({selectedColor.code})
              </span>
            </p>
          )}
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
