'use client';

import { Check } from 'lucide-react';
import type { BedSizeGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';

/**
 * Step 1 — Size Selection
 *
 * Self-contained card with:
 *  - Numbered section header  "1. Size *"
 *  - Two dropdowns side-by-side: Mattress Width / Mattress Length
 *  - Green confirmation bar once both are chosen ("Selected Size: 180 × 200 cm (King)")
 *
 * All options come from `group` (CMS-ready — no hardcoded values in this component).
 * `sizeLabels` in `group` provides the optional name map (King, Queen, etc.).
 */
export function GroupBedSize({
  group,
  value,
  onChange,
  locale,
  step = 1,
}: {
  group: BedSizeGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  /** Step number shown in the section header (default 1). */
  step?: number;
}) {
  const sel = value.kind === 'bed-size' ? value : { kind: 'bed-size' as const };

  const selectedWidth = group.widths.find((w) => w.id === sel.widthId);
  const selectedLength = group.lengths.find((l) => l.id === sel.lengthId);
  const bothSelected = !!selectedWidth && !!selectedLength;

  // Look up the size name (King, Queen, …) from the CMS-supplied map.
  const sizeNameEntry =
    bothSelected && group.sizeLabels
      ? group.sizeLabels.find(
          (s) => s.widthCm === selectedWidth.cm && s.lengthCm === selectedLength.cm,
        )
      : undefined;

  const sizeName = sizeNameEntry ? pick(sizeNameEntry.label, locale) : undefined;

  const confirmationText = bothSelected
    ? `${selectedWidth.cm} × ${selectedLength.cm} ${locale === 'he' ? 'ס״מ' : 'cm'}${sizeName ? ` (${sizeName})` : ''}`
    : null;

  // Labels
  const t = {
    widthLabel: locale === 'he' ? 'רוחב המזרן' : 'Mattress Width',
    lengthLabel: locale === 'he' ? 'אורך המזרן' : 'Mattress Length',
    selectWidth: locale === 'he' ? 'בחר רוחב' : 'Select width',
    selectLength: locale === 'he' ? 'בחר אורך' : 'Select length',
    unit: locale === 'he' ? 'ס״מ' : 'cm',
    selectedSize: locale === 'he' ? 'מידה נבחרת' : 'Selected Size',
  };

  const selectCls =
    'w-full appearance-none rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm text-ink ' +
    'focus:border-clay focus:outline-none cursor-pointer transition-colors hover:border-sand-400';

  return (
    <div className="overflow-hidden rounded-2xl border border-sand-200 bg-white">
      {/* ── Section header ── */}
      <div className="px-5 pt-5 pb-4">
        <h2 className="text-base font-bold text-ink">
          <span className="font-normal text-ink-muted">{step}.&nbsp;</span>
          {pick(group.title, locale)}
          {group.required && <span className="ms-1 text-clay">*</span>}
        </h2>
      </div>

      {/* ── Dropdowns ── */}
      <div className="grid grid-cols-2 gap-4 px-5">
        {/* Width */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-ink">{t.widthLabel}</label>
          <div className="relative">
            <select
              value={sel.widthId ?? ''}
              onChange={(e) =>
                onChange({ ...sel, kind: 'bed-size', widthId: e.target.value || undefined })
              }
              className={selectCls}
            >
              <option value="">{t.selectWidth}</option>
              {group.widths.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.cm} {t.unit}
                  {w.priceDelta > 0 ? ` (+${formatPrice(w.priceDelta, locale)})` : ''}
                </option>
              ))}
            </select>
            {/* Custom chevron */}
            <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-muted">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </div>
        </div>

        {/* Length */}
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-ink">{t.lengthLabel}</label>
          <div className="relative">
            <select
              value={sel.lengthId ?? ''}
              onChange={(e) =>
                onChange({ ...sel, kind: 'bed-size', lengthId: e.target.value || undefined })
              }
              className={selectCls}
            >
              <option value="">{t.selectLength}</option>
              {group.lengths.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.cm} {t.unit}
                </option>
              ))}
            </select>
            <span className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-muted">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </div>
        </div>
      </div>

      {/* ── Green confirmation bar ── */}
      <div
        className={`mx-5 mb-5 mt-4 flex items-center justify-between rounded-xl px-4 py-3 transition-all duration-300 ${
          confirmationText
            ? 'bg-emerald-50 opacity-100'
            : 'bg-sand-50 opacity-0 pointer-events-none h-0 my-0 py-0'
        }`}
        aria-live="polite"
      >
        {confirmationText && (
          <>
            <p className="text-sm text-emerald-800">
              <span className="font-semibold">{t.selectedSize}:&nbsp;</span>
              {confirmationText}
            </p>
            <span className="ms-3 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
              <Check size={14} />
            </span>
          </>
        )}
      </div>
    </div>
  );
}
