'use client';

import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { MattressGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';

export function GroupMattress({
  group,
  value,
  onChange,
  locale,
  widthId,
  bedSizeLabel,
}: {
  group: MattressGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  widthId?: string;
  bedSizeLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const selId = value.kind === 'addon-mattress' ? value.typeId : undefined;
  const selected = group.types.find((t) => t.id === selId);
  const on = !!selId;

  // Cheapest compatible price for the "+from" hint.
  const compatible = widthId ? group.types.filter((t) => t.widthIds.includes(widthId)) : group.types;
  const fromPrice = compatible.length ? Math.min(...compatible.map((t) => t.price)) : 0;

  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const handleYes = () => {
    if (selId) return;
    setOpen(true);
  };

  return (
    <div>
      <div className="flex items-center gap-3">
        <img
          src={selected?.image ?? group.types[0]?.image}
          alt=""
          className="h-14 w-14 shrink-0 rounded-lg object-cover"
          loading="lazy"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">
            {selected ? pick(selected.name, locale) : pick(group.title, locale)}
          </p>
          <p className="text-xs text-ink-muted">
            {selected
              ? `${selected.description ? pick(selected.description, locale) : ''}`
              : locale === 'he' ? 'בחר מזרן תואם למידה' : 'Choose a size-matched mattress'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span className="text-xs font-semibold text-clay">
            {selected ? `+${formatPrice(selected.price, locale)}` : `+${formatPrice(fromPrice, locale)}`}
          </span>
          <div className="flex gap-1 rounded-full bg-sand-100 p-0.5">
            <button
              type="button"
              onClick={handleYes}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${on ? 'bg-emerald-500 text-white' : 'text-ink-muted hover:text-ink'}`}
            >
              {locale === 'he' ? 'כן' : 'Yes'}
            </button>
            <button
              type="button"
              onClick={() => onChange({ kind: 'addon-mattress' })}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${!on ? 'bg-ink text-white' : 'text-ink-muted hover:text-ink'}`}
            >
              {locale === 'he' ? 'לא' : 'No'}
            </button>
          </div>
        </div>
      </div>

      {selected && (
        <button onClick={() => setOpen(true)} className="mt-2 w-full rounded-xl border border-sand-300 py-2 text-xs font-medium text-ink hover:border-clay hover:text-clay transition-colors">
          {locale === 'he' ? 'החלף מזרן' : 'Change mattress'}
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
                  <p className="text-xs text-ink-muted">{locale === 'he' ? 'מתאים למידה' : 'Matched to'}: {bedSizeLabel}</p>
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
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-start transition-colors ${active ? 'border-clay bg-clay/5' : 'border-sand-200 hover:border-clay'}`}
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
