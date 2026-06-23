import type { SizeGroup, SizeSelection } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick, formatPrice } from '@/lib/utils';
import { sizeLabel } from '@/lib/configurator/engine';
import { SectionCard, StepHeader, SelectedPill, FancySelect } from './primitives';

export function SizeSection({
  group,
  step,
  value,
  onChange,
  locale,
}: {
  group: SizeGroup;
  step: number;
  value: SizeSelection;
  onChange: (v: SizeSelection) => void;
  locale: Locale;
}) {
  const unit = locale === 'he' ? 'ס״מ' : 'cm';
  const widthOpts = group.widths.map((w) => ({
    value: String(w.cm),
    label: `${w.cm} ${unit}${w.priceDelta > 0 ? ` (+${formatPrice(w.priceDelta, locale)})` : ''}`,
  }));
  const lengthOpts = group.lengths.map((l) => ({
    value: String(l.cm),
    label: `${l.cm} ${unit}${l.priceDelta ? ` (+${formatPrice(l.priceDelta, locale)})` : ''}`,
  }));

  const label = sizeLabel(group, value, locale);

  return (
    <SectionCard>
      <StepHeader n={step} title={pick(group.title, locale)} required={group.required} />
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-ink">{pick(group.widthLabel, locale)}</label>
          <FancySelect
            value={value.widthCm ? String(value.widthCm) : ''}
            onChange={(v) => onChange({ ...value, kind: 'size', widthCm: v ? Number(v) : undefined })}
            options={widthOpts}
            placeholder={locale === 'he' ? 'בחר רוחב' : 'Select width'}
          />
        </div>
        <div>
          <label className="mb-2 block text-sm font-medium text-ink">{pick(group.lengthLabel, locale)}</label>
          <FancySelect
            value={value.lengthCm ? String(value.lengthCm) : ''}
            onChange={(v) => onChange({ ...value, kind: 'size', lengthCm: v ? Number(v) : undefined })}
            options={lengthOpts}
            placeholder={locale === 'he' ? 'בחר אורך' : 'Select length'}
          />
        </div>
      </div>
      {label && (
        <div className="mt-4">
          <SelectedPill label={pick(group.selectedLabel ?? group.title, locale)} value={label} />
        </div>
      )}
    </SectionCard>
  );
}
