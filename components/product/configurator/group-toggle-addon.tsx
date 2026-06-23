'use client';

import type { ToggleAddonGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';

/** Add-on row: thumbnail + title/description + price + Yes/No toggle. */
export function GroupToggleAddon({
  group,
  value,
  onChange,
  locale,
}: {
  group: ToggleAddonGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
}) {
  const on = value.kind === 'addon-toggle' ? value.on : false;

  return (
    <div className="flex items-center gap-3">
      {group.previewImage && (
        <img src={group.previewImage} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" loading="lazy" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">{pick(group.title, locale)}</p>
        {group.description && <p className="text-xs text-ink-muted">{pick(group.description, locale)}</p>}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="text-xs font-semibold text-clay">+{formatPrice(group.price, locale)}</span>
        <div className="flex gap-1 rounded-full bg-sand-100 p-0.5">
          {[
            { v: true, label: locale === 'he' ? 'כן' : 'Yes' },
            { v: false, label: locale === 'he' ? 'לא' : 'No' },
          ].map((opt) => (
            <button
              key={String(opt.v)}
              type="button"
              onClick={() => onChange({ kind: 'addon-toggle', on: opt.v })}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                on === opt.v
                  ? opt.v
                    ? 'bg-emerald-500 text-white'
                    : 'bg-ink text-white'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
