'use client';

import { useEffect, useState } from 'react';
import { Check, X, Bed } from 'lucide-react';
import type { MattressGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';
import { GroupHeading } from './group-heading';

export function GroupMattress({
  group,
  value,
  onChange,
  locale,
  step,
  widthId,
  bedSizeLabel,
}: {
  group: MattressGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  step: number;
  widthId?: string; // selected bed-size width
  bedSizeLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const selId = value.kind === 'addon-mattress' ? value.typeId : undefined;
  const selected = group.types.find((t) => t.id === selId);

  // Only mattresses compatible with the chosen bed size.
  const compatible = widthId ? group.types.filter((t) => t.widthIds.includes(widthId)) : group.types;

  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <div>
      <GroupHeading step={step} title={pick(group.title, locale)} complete={!!selId} />

      {selected ? (
        <div className="flex items-center gap-3 rounded-xl border border-clay bg-clay/5 p-3">
          <img src={selected.image} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-ink">{pick(selected.name, locale)}</p>
            <p className="text-sm text-clay">+{formatPrice(selected.price, locale)}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setOpen(true)} className="text-xs text-ink-muted underline hover:text-ink">
              {locale === 'he' ? 'שנה' : 'Change'}
            </button>
            <button onClick={() => onChange({ kind: 'addon-mattress' })} className="text-xs text-clay underline">
              {locale === 'he' ? 'הסר' : 'Remove'}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-sand-300 py-3 text-sm font-medium text-ink hover:border-clay hover:text-clay transition-colors"
        >
          <Bed size={16} />
          {locale === 'he' ? 'בחר מזרן' : 'Choose a mattress'}
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-ink/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative z-10 w-full max-w-lg rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-sand-200 p-4">
              <div>
                <h3 className="font-bold text-ink">{locale === 'he' ? 'בחירת מזרן' : 'Choose a mattress'}</h3>
                {bedSizeLabel && (
                  <p className="text-xs text-ink-muted">
                    {locale === 'he' ? 'מתאים למידה' : 'Matched to'}: {bedSizeLabel}
                  </p>
                )}
              </div>
              <button onClick={() => setOpen(false)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-sand-100">
                <X size={16} />
              </button>
            </div>

            <div className="max-h-[60vh] space-y-2 overflow-y-auto p-4">
              {!widthId && (
                <p className="rounded-lg bg-sand-100 px-3 py-2 text-center text-xs text-ink-muted">
                  {locale === 'he' ? 'בחר תחילה מידת מיטה לסינון אוטומטי' : 'Select a bed size first for auto-matching'}
                </p>
              )}
              {compatible.map((t) => {
                const active = t.id === selId;
                return (
                  <button
                    key={t.id}
                    onClick={() => { onChange({ kind: 'addon-mattress', typeId: t.id }); setOpen(false); }}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-start transition-colors ${
                      active ? 'border-clay bg-clay/5' : 'border-sand-200 hover:border-clay'
                    }`}
                  >
                    <img src={t.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-ink">{pick(t.name, locale)}</p>
                      {t.description && <p className="text-xs text-ink-muted">{pick(t.description, locale)}</p>}
                      <p className="mt-0.5 text-sm font-semibold text-clay">+{formatPrice(t.price, locale)}</p>
                    </div>
                    {active && <Check size={18} className="text-clay" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
