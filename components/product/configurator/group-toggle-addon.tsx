'use client';

import type { ToggleAddonGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';
import { GroupHeading } from './group-heading';

export function GroupToggleAddon({
  group,
  value,
  onChange,
  locale,
  step,
}: {
  group: ToggleAddonGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  step: number;
}) {
  const on = value.kind === 'addon-toggle' ? value.on : false;

  return (
    <div>
      <GroupHeading step={step} title={pick(group.title, locale)} complete={on} />
      <div className="flex items-center justify-between rounded-xl border border-sand-300 bg-white px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm text-ink">{pick(group.title, locale)}</span>
          <span className="text-sm font-semibold text-clay">+{formatPrice(group.price, locale)}</span>
        </div>
        <div className="flex gap-1 rounded-full bg-sand-100 p-1">
          {[
            { v: false, label: locale === 'he' ? 'לא' : 'No' },
            { v: true, label: locale === 'he' ? 'כן' : 'Yes' },
          ].map((opt) => (
            <button
              key={String(opt.v)}
              type="button"
              onClick={() => onChange({ kind: 'addon-toggle', on: opt.v })}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                on === opt.v ? 'bg-clay text-white' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {on && group.previewImage && (
        <div className="mt-3 overflow-hidden rounded-xl border border-sand-200">
          <img src={group.previewImage} alt="" className="h-40 w-full object-cover" loading="lazy" />
        </div>
      )}
    </div>
  );
}
