import type { SizeGroup, SizeSelection } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick, formatPrice } from '@/lib/utils';
import { sizeLabel } from '@/lib/configurator/engine';
import { SelectedPill, FancySelect } from './primitives';

export function SizeSection({
  group,
  value,
  onChange,
  locale,
}: {
  group: SizeGroup;
  value: SizeSelection;
  onChange: (v: SizeSelection) => void;
  locale: Locale;
}) {
  const unit = locale === 'he' ? 'ס״מ' : 'cm';
  const otherLabel = locale === 'he' ? 'אחר' : 'Other';

  const widthOpts = [
    ...group.widths.map((w) => ({
      value: String(w.cm),
      label: `${w.cm} ${unit}${w.priceDelta > 0 ? ` (+${formatPrice(w.priceDelta, locale)})` : ''}`,
    })),
    ...(group.allowOther ? [{ value: 'other', label: otherLabel }] : []),
  ];
  const lengthOpts = [
    ...group.lengths.map((l) => ({
      value: String(l.cm),
      label: `${l.cm} ${unit}${l.priceDelta ? ` (+${formatPrice(l.priceDelta, locale)})` : ''}`,
    })),
    ...(group.allowOther ? [{ value: 'other', label: otherLabel }] : []),
  ];

  const widthSelectValue = value.widthOther ? 'other' : value.widthCm ? String(value.widthCm) : '';
  const lengthSelectValue = value.lengthOther ? 'other' : value.lengthCm ? String(value.lengthCm) : '';

  const onWidth = (v: string) =>
    v === 'other'
      ? onChange({ ...value, kind: 'size', widthOther: true, widthCm: undefined })
      : onChange({ ...value, kind: 'size', widthOther: false, widthCm: v ? Number(v) : undefined });
  const onLength = (v: string) =>
    v === 'other'
      ? onChange({ ...value, kind: 'size', lengthOther: true, lengthCm: undefined })
      : onChange({ ...value, kind: 'size', lengthOther: false, lengthCm: v ? Number(v) : undefined });

  const label = sizeLabel(group, value, locale);

  const customInput = (
    val: number | undefined,
    onVal: (n: number | undefined) => void,
    placeholder: string,
  ) => (
    <div className="relative mt-2">
      <input
        type="number"
        min={1}
        max={400}
        value={val ?? ''}
        onChange={(e) => onVal(e.target.value ? Math.min(400, Math.max(1, Number(e.target.value))) : undefined)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-sand-300 bg-white px-4 py-3 pe-12 text-sm text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-clay"
      />
      <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-sm font-medium text-ink-muted">
        {unit}
      </span>
    </div>
  );

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-ink">{pick(group.widthLabel, locale)}</label>
          <FancySelect
            value={widthSelectValue}
            onChange={onWidth}
            options={widthOpts}
            placeholder={locale === 'he' ? 'בחר רוחב' : 'Choose width'}
          />
          {value.widthOther &&
            customInput(value.widthCm, (n) => onChange({ ...value, kind: 'size', widthOther: true, widthCm: n }), locale === 'he' ? 'הזן רוחב' : 'Enter width')}
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-ink">{pick(group.lengthLabel, locale)}</label>
          <FancySelect
            value={lengthSelectValue}
            onChange={onLength}
            options={lengthOpts}
            placeholder={locale === 'he' ? 'בחר אורך' : 'Choose length'}
          />
          {value.lengthOther &&
            customInput(value.lengthCm, (n) => onChange({ ...value, kind: 'size', lengthOther: true, lengthCm: n }), locale === 'he' ? 'הזן אורך' : 'Enter length')}
        </div>
      </div>
      {label && (
        <div className="mt-4">
          <SelectedPill label={pick(group.selectedLabel ?? group.title, locale)} value={label} />
        </div>
      )}
    </>
  );
}
