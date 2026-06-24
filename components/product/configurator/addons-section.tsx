import { Package, BedDouble, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AddonsGroup, AddonItem, AddonsSelection } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick, formatPrice } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { YesNoToggle } from './primitives';

const ICONS: Record<string, ReactNode> = {
  package: <Package className="h-4 w-4" />,
  bed: <BedDouble className="h-4 w-4" />,
  sparkles: <Sparkles className="h-4 w-4" />,
};

function AddonRow({
  item,
  choice,
  onChoice,
  onPicker,
  locale,
}: {
  item: AddonItem;
  choice: 'yes' | 'no' | undefined;
  onChoice: (v: 'yes' | 'no') => void;
  onPicker?: () => void;
  locale: Locale;
}) {
  const img = item.image ? imageUrl(item.image) : '';
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          {item.icon && ICONS[item.icon]} {pick(item.category, locale)}
        </div>
        <span className="text-sm font-semibold text-ink">+{formatPrice(item.price, locale)}</span>
      </div>

      <div className="grid grid-cols-[72px_1fr] items-start gap-3 sm:grid-cols-[80px_1fr_auto] sm:items-center sm:gap-4">
        {item.picker && onPicker ? (
          <button
            type="button"
            onClick={onPicker}
            aria-label={locale === 'he' ? `החלף ${pick(item.category, locale)}` : `Change ${pick(item.category, locale)}`}
            className="overflow-hidden rounded-lg ring-offset-2 transition-all duration-200 hover:ring-2 hover:ring-clay/40 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            {img ? (
              <img src={img} alt={pick(item.title, locale)} className="aspect-square w-full object-cover" loading="lazy" />
            ) : (
              <div className="aspect-square w-full bg-sand-100" />
            )}
          </button>
        ) : img ? (
          <img src={img} alt={pick(item.title, locale)} className="aspect-square w-full rounded-lg object-cover" loading="lazy" />
        ) : (
          <div className="aspect-square w-full rounded-lg bg-sand-100" />
        )}

        <div className="min-w-0">
          <p className="font-semibold text-ink">{pick(item.title, locale)}</p>
          {item.description && (
            <p className="whitespace-pre-line text-sm text-ink-muted">{pick(item.description, locale)}</p>
          )}
        </div>

        <div className="col-span-2 sm:col-span-1">
          <YesNoToggle
            value={choice}
            onChange={onChoice}
            locale={locale}
            yesLabel={item.addLabel ? pick(item.addLabel, locale) : undefined}
          />
        </div>
      </div>

      {choice === 'yes' && item.changeLabel && onPicker && (
        <button
          type="button"
          onClick={onPicker}
          className="mt-4 w-full rounded-xl border border-sand-200 bg-white px-4 py-3 text-sm font-semibold text-ink transition-all duration-200 hover:border-sand-400 hover:bg-sand-100 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
        >
          {pick(item.changeLabel, locale)}
        </button>
      )}
    </div>
  );
}

export function AddonsSection({
  group,
  value,
  onChange,
  onPicker,
  locale,
}: {
  group: AddonsGroup;
  value: AddonsSelection;
  onChange: (v: AddonsSelection) => void;
  onPicker: (itemId: string) => void;
  locale: Locale;
}) {
  const setItem = (itemId: string, v: 'yes' | 'no') =>
    onChange({ kind: 'addons', choices: { ...value.choices, [itemId]: v } });

  return (
    <>
      {group.items.map((item, i) => (
        <div key={item.id}>
          {i > 0 && <div className="my-5 border-t border-sand-200" />}
          <AddonRow
            item={item}
            choice={value.choices[item.id]}
            onChoice={(v) => setItem(item.id, v)}
            onPicker={item.picker ? () => onPicker(item.id) : undefined}
            locale={locale}
          />
        </div>
      ))}
    </>
  );
}
