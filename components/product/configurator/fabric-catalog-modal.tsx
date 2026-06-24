'use client';

import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { FabricCatalog } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';

export function FabricCatalogModal({
  catalogs,
  initialCatalogId,
  currentCatalogId,
  currentColorId,
  onConfirm,
  onClose,
  locale,
}: {
  catalogs: FabricCatalog[];
  initialCatalogId: string;
  currentCatalogId?: string;
  currentColorId?: string;
  onConfirm: (catalogId: string, colorId: string) => void;
  onClose: () => void;
  locale: Locale;
}) {
  const [modalCatalogId, setModalCatalogId] = useState(initialCatalogId);
  const [modalColorId, setModalColorId] = useState(
    initialCatalogId === currentCatalogId ? currentColorId ?? '' : '',
  );

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const catalog = catalogs.find((c) => c.id === modalCatalogId) ?? catalogs[0];
  const selected = catalog.colors.find((c) => c.id === modalColorId);
  const availableCount = catalog.colors.filter((c) => c.status !== 'out_of_stock').length;

  const switchCatalog = (id: string) => {
    setModalCatalogId(id);
    setModalColorId(id === currentCatalogId ? currentColorId ?? '' : '');
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-sand-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-sand-200 bg-gradient-to-r from-clay/10 to-transparent px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-clay">
              {locale === 'he' ? 'ספריית בדים' : 'Fabric Library'}
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-ink sm:text-xl">
              {locale === 'he' ? 'בחר בד וצבע' : 'Choose Your Fabric & Color'}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label={locale === 'he' ? 'סגור' : 'Close'}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-sand-200 bg-white text-ink-muted transition-all duration-200 hover:rotate-90 hover:bg-sand-100 hover:text-ink active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Catalog tabs */}
        <div className="border-b border-sand-200 bg-sand-50 px-5 sm:px-6">
          <div className="flex gap-1 overflow-x-auto py-2 no-scrollbar">
            {catalogs.map((c) => {
              const active = c.id === modalCatalogId;
              return (
                <button
                  key={c.id}
                  onClick={() => switchCatalog(c.id)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-1 ${
                    active
                      ? 'bg-clay text-white shadow-sm'
                      : 'text-ink-muted hover:bg-white hover:text-ink'
                  }`}
                >
                  {pick(c.name, locale)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,420px)]">
            {/* Info + color grid */}
            <div className="min-w-0">
              <div className="mb-4">
                <h4 className="text-xl font-bold text-ink">{pick(catalog.name, locale)}</h4>
                {catalog.description && (
                  <p className="mt-1 text-sm text-ink-muted">{pick(catalog.description, locale)}</p>
                )}
                {!!catalog.tags?.length && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {catalog.tags.map((t, i) => (
                      <span
                        key={i}
                        className="rounded-full border border-sand-200 bg-sand-100 px-3 py-1 text-xs font-medium text-ink"
                      >
                        {pick(t, locale)}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">
                  {locale === 'he' ? 'בחר צבע' : 'Select a color'}
                  <span className="ms-2 text-xs font-normal text-ink-muted">
                    ({availableCount} {locale === 'he' ? 'זמינים' : 'available'})
                  </span>
                </p>
                {selected && (
                  <span className="text-xs text-ink-muted">
                    {locale === 'he' ? 'נבחר' : 'Selected'}:{' '}
                    <span className="font-semibold text-ink">
                      {selected.code} {pick(selected.name, locale)}
                    </span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {catalog.colors.map((c) => {
                  const available = c.status !== 'out_of_stock';
                  const active = available && modalColorId === c.id;
                  return (
                    <button
                      key={c.id}
                      disabled={!available}
                      onClick={() => available && setModalColorId(c.id)}
                      title={available ? `${c.code} ${pick(c.name, locale)}` : locale === 'he' ? 'אזל' : 'Unavailable'}
                      className={`group relative flex items-center gap-2.5 rounded-xl border-2 p-2 text-start transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-1 ${
                        active
                          ? 'border-clay bg-clay/10 shadow-sm'
                          : available
                          ? 'border-sand-200 bg-white hover:-translate-y-0.5 hover:border-clay/40 hover:bg-sand-100/60 hover:shadow-sm active:translate-y-0 active:scale-95'
                          : 'cursor-not-allowed border-sand-200 bg-sand-100/50 opacity-60'
                      }`}
                    >
                      <span
                        className={`relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border ${
                          active ? 'border-clay ring-2 ring-clay/30' : 'border-black/10'
                        }`}
                        style={{ background: c.hex }}
                      >
                        {!available && (
                          <span className="absolute inset-0 grid place-items-center">
                            <span className="block h-px w-12 rotate-45 bg-ink/70" />
                          </span>
                        )}
                        {active && (
                          <span className="absolute -end-1 -top-1 grid h-4 w-4 place-items-center rounded-full bg-clay text-white shadow">
                            <Check className="h-2.5 w-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-semibold tabular-nums text-ink-muted">{c.code}</span>
                        <span className="block truncate text-xs font-medium text-ink">{pick(c.name, locale)}</span>
                        {!available && (
                          <span className="block text-[10px] font-medium uppercase tracking-wide text-ink-muted">
                            {locale === 'he' ? 'אזל' : 'Unavailable'}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Catalog image */}
            <div className="order-first lg:order-last">
              <div className="overflow-hidden rounded-xl border border-sand-200 bg-sand-100 shadow-sm">
                {catalog.fullImage ? (
                  <img
                    src={imageUrl(catalog.fullImage)}
                    alt={`${pick(catalog.name, locale)} catalog`}
                    className="aspect-[3/4] w-full object-cover"
                  />
                ) : (
                  <div className="aspect-[3/4] w-full bg-sand-100" />
                )}
              </div>
              <p className="mt-2 text-center text-xs text-ink-muted">
                {locale === 'he' ? 'קטלוג מלא — כל הצבעים מוצגים' : 'Full catalog — all colors shown above'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse items-stretch gap-2 border-t border-sand-200 bg-sand-100/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-ink-muted">
            {selected
              ? `${pick(catalog.name, locale)} – ${selected.code} ${pick(selected.name, locale)}`
              : locale === 'he' ? 'בחר צבע כדי להמשיך' : 'Pick a color to continue'}
          </p>
          <div className="flex gap-2 sm:gap-3">
            <button
              onClick={onClose}
              className="flex-1 rounded-xl border border-sand-200 bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-all duration-200 hover:bg-sand-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 sm:flex-none"
            >
              {locale === 'he' ? 'ביטול' : 'Cancel'}
            </button>
            <button
              onClick={() => modalColorId && onConfirm(modalCatalogId, modalColorId)}
              disabled={!modalColorId}
              className="flex-1 rounded-xl bg-clay px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-clay-dark hover:shadow-md active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 sm:flex-none"
            >
              {locale === 'he' ? 'אישור בחירה' : 'Confirm Selection'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
