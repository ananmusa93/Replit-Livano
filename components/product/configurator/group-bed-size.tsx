'use client';

import type { BedSizeGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';
import { GroupHeading } from './group-heading';

export function GroupBedSize({
  group,
  value,
  onChange,
  locale,
  step,
}: {
  group: BedSizeGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  step: number;
}) {
  const sel = value.kind === 'bed-size' ? value : { kind: 'bed-size' as const };
  const width = group.widths.find((w) => w.id === sel.widthId);
  const length = group.lengths.find((l) => l.id === sel.lengthId);
  const complete = !!sel.widthId && !!sel.lengthId;

  const selectClass =
    'w-full rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-sm text-ink focus:border-clay focus:outline-none';

  return (
    <div>
      <GroupHeading step={step} title={pick(group.title, locale)} required={group.required} complete={complete} />
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-xs text-ink-muted">{locale === 'he' ? 'רוחב' : 'Width'}</span>
          <select
            value={sel.widthId ?? ''}
            onChange={(e) => onChange({ ...sel, kind: 'bed-size', widthId: e.target.value || undefined })}
            className={selectClass}
          >
            <option value="">{locale === 'he' ? 'בחר רוחב' : 'Select width'}</option>
            {group.widths.map((w) => (
              <option key={w.id} value={w.id}>
                {pick(w.label, locale)} ({w.cm} {locale === 'he' ? 'ס״מ' : 'cm'})
                {w.priceDelta > 0 ? ` +${formatPrice(w.priceDelta, locale)}` : ''}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-ink-muted">{locale === 'he' ? 'אורך' : 'Length'}</span>
          <select
            value={sel.lengthId ?? ''}
            onChange={(e) => onChange({ ...sel, kind: 'bed-size', lengthId: e.target.value || undefined })}
            className={selectClass}
          >
            <option value="">{locale === 'he' ? 'בחר אורך' : 'Select length'}</option>
            {group.lengths.map((l) => (
              <option key={l.id} value={l.id}>
                {pick(l.label, locale)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {complete && width && length && (
        <div className="mt-3 rounded-xl bg-sand-100 px-4 py-3 text-center">
          <span className="text-xs text-ink-muted">{locale === 'he' ? 'מידה נבחרת' : 'Selected size'}</span>
          <p className="text-lg font-bold text-ink">
            {width.cm} × {length.cm} {locale === 'he' ? 'ס״מ' : 'cm'}
          </p>
        </div>
      )}
    </div>
  );
}
