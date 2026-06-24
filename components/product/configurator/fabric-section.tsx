import type { FabricGroup, FabricSelection } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { fabricLabel } from '@/lib/configurator/engine';
import { SelectedPill } from './primitives';

export function FabricSection({
  group,
  value,
  onOpenCatalog,
  locale,
}: {
  group: FabricGroup;
  value: FabricSelection;
  onOpenCatalog: (catalogId: string) => void;
  locale: Locale;
}) {
  const label = fabricLabel(group, value, locale);
  const activeCatalogId = value.catalogId ?? group.catalogs[0]?.id;

  return (
    <>
      <p className="mb-2 text-sm font-medium text-ink">{pick(group.catalogPrompt, locale)}</p>
      {group.catalogHint && <p className="mb-3 text-xs text-ink-muted">{pick(group.catalogHint, locale)}</p>}

      <div className="flex flex-wrap gap-2">
        {group.catalogs.map((c) => {
          const active = c.id === activeCatalogId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onOpenCatalog(c.id)}
              className={`rounded-xl border px-5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'border-clay bg-clay/10 text-clay-dark'
                  : 'border-sand-200 bg-sand-100 text-ink hover:border-sand-400'
              }`}
            >
              {pick(c.name, locale)}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onOpenCatalog(activeCatalogId)}
        className="mt-3 text-sm font-semibold text-clay hover:underline"
      >
        {locale === 'he' ? 'צפה בקטלוג המלא ←' : 'View Full Catalog →'}
      </button>

      {label && (
        <div className="mt-4">
          <SelectedPill label={pick(group.selectedLabel ?? group.title, locale)} value={label} />
        </div>
      )}
    </>
  );
}
