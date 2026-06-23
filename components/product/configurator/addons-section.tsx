import { Package, BedDouble, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AddonsGroup, AddonItem, AddonsSelection } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick, formatPrice } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { SectionCard, StepHeader, YesNoToggle } from './primitives';

const ICONS: Record<string, ReactNode> = {
  package: <Package className="h-4 w-4" />,
  bed: <BedDouble className="h-4 w-4" />,
  sparkles: <Sparkles className="h-4 w-4" />,
};

function AddonRow({
  item,
  on,
  onChange,
  locale,
}: {
  item: AddonItem;
  on: boolean;
  onChange: (on: boolean) => void;
  locale: Locale;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-ink">
          {item.icon && ICONS[item.icon]} {pick(item.category, locale)}
        </div>
        <span className="text-sm font-semibold text-ink">+{formatPrice(item.price, locale)}</span>
      </div>
      <div className="grid grid-cols-[72px_1fr_auto] items-center gap-3 sm:grid-cols-[80px_1fr_auto] sm:gap-4">
        {item.image ? (
          <img
            src={imageUrl(item.image)}
            alt={pick(item.title, locale)}
            className="aspect-square w-full rounded-lg object-cover"
            loading="lazy"
          />
        ) : (
          <div className="aspect-square w-full rounded-lg bg-sand-100" />
        )}
        <div className="min-w-0">
          <p className="font-semibold text-ink">{pick(item.title, locale)}</p>
          {item.description && (
            <p className="whitespace-pre-line text-sm text-ink-muted">{pick(item.description, locale)}</p>
          )}
        </div>
        <YesNoToggle on={on} onChange={onChange} locale={locale} />
      </div>
    </div>
  );
}

export function AddonsSection({
  group,
  step,
  value,
  onChange,
  locale,
}: {
  group: AddonsGroup;
  step: number;
  value: AddonsSelection;
  onChange: (v: AddonsSelection) => void;
  locale: Locale;
}) {
  const setItem = (itemId: string, on: boolean) =>
    onChange({ kind: 'addons', on: { ...value.on, [itemId]: on } });

  return (
    <SectionCard>
      <StepHeader n={step} title={pick(group.title, locale)} />
      {group.items.map((item, i) => (
        <div key={item.id}>
          {i > 0 && <div className="my-5 border-t border-sand-200" />}
          <AddonRow
            item={item}
            on={!!value.on[item.id]}
            onChange={(on) => setItem(item.id, on)}
            locale={locale}
          />
        </div>
      ))}
    </SectionCard>
  );
}
