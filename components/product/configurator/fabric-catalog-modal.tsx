'use client';

import { useEffect, useState } from 'react';
import { X, Check } from 'lucide-react';
import type { FabricCatalog } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

export function FabricCatalogModal({
  catalogs,
  initialCatalogId,
  selectedColorId,
  onSelect,
  onClose,
  locale,
}: {
  catalogs: FabricCatalog[];
  initialCatalogId: string;
  selectedColorId?: string;
  onSelect: (catalogId: string, colorId: string) => void;
  onClose: () => void;
  locale: Locale;
}) {
  const [activeCatId, setActiveCatId] = useState(initialCatalogId);
  const activeCat = catalogs.find((c) => c.id === activeCatId) ?? catalogs[0];

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', esc);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header: catalog switcher slider */}
        <div className="border-b border-sand-200 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-ink">{locale === 'he' ? 'קטלוג בדים' : 'Fabric catalog'}</h3>
            <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full hover:bg-sand-100">
              <X size={16} />
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {catalogs.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCatId(c.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  c.id === activeCatId ? 'bg-clay text-white' : 'bg-sand-100 text-ink hover:bg-sand-200'
                }`}
              >
                {pick(c.name, locale)}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-4 overflow-y-auto p-4 sm:flex-row">
          {/* Texture + full catalog image */}
          <div className="sm:w-1/2 shrink-0">
            <img
              src={activeCat.fullCatalogImage}
              alt={pick(activeCat.name, locale)}
              className="aspect-square w-full rounded-xl object-cover"
            />
            {activeCat.description && (
              <p className="mt-2 text-xs text-ink-muted">{pick(activeCat.description, locale)}</p>
            )}
          </div>

          {/* Selectable colors */}
          <div className="flex-1">
            <p className="mb-2 text-sm font-semibold text-ink">{locale === 'he' ? 'בחר צבע' : 'Select color'}</p>
            <div className="grid grid-cols-2 gap-2">
              {activeCat.colors.map((color) => {
                const oos = color.status === 'out_of_stock';
                const active = activeCat.id === activeCatId && color.id === selectedColorId;
                return (
                  <button
                    key={color.id}
                    disabled={oos}
                    onClick={() => { onSelect(activeCat.id, color.id); onClose(); }}
                    className={`flex items-center gap-2 rounded-lg border p-2 text-start transition-colors ${
                      active ? 'border-clay bg-clay/5' : 'border-sand-200'
                    } ${oos ? 'cursor-not-allowed opacity-50' : 'hover:border-clay'}`}
                  >
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-sand-300"
                      style={{ backgroundColor: color.hex }}
                    >
                      {active && <Check size={14} className="text-white drop-shadow" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-ink">{pick(color.name, locale)}</span>
                      <span className="block text-[10px] text-ink-muted">
                        {color.code}
                        {oos && ` · ${locale === 'he' ? 'אזל' : 'Out of stock'}`}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
