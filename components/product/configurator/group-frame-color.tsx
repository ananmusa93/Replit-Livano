'use client';

import { Check } from 'lucide-react';
import type { FrameColorGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';

export function GroupFrameColor({
  group,
  value,
  onChange,
  locale,
}: {
  group: FrameColorGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
}) {
  const selId = value.kind === 'frame-color' ? value.swatchId : undefined;

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {group.swatches.map((s) => {
          const active = s.id === selId;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onChange({ kind: 'frame-color', swatchId: s.id })}
              className="flex flex-col items-center gap-1.5"
              title={pick(s.name, locale)}
            >
              <span
                className={`grid h-11 w-11 place-items-center rounded-full border-2 transition-all ${
                  active ? 'border-clay ring-2 ring-clay/30' : 'border-sand-300'
                }`}
                style={{ backgroundColor: s.hex }}
              >
                {active && <Check size={16} className="text-white drop-shadow" />}
              </span>
              <span className={`text-xs ${active ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
                {pick(s.name, locale)}
              </span>
              {s.priceDelta > 0 && <span className="text-[10px] text-clay">+{formatPrice(s.priceDelta, locale)}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
