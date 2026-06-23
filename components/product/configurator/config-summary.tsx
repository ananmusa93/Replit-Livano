import type { Locale } from '@/lib/i18n/routing';
import { formatPrice } from '@/lib/utils';
import type { ComputedConfig } from '@/lib/configurator/engine';

export function ConfigSummary({
  config,
  locale,
}: {
  config: ComputedConfig;
  locale: Locale;
}) {
  if (config.summary.length === 0) return null;

  return (
    <div className="rounded-xl bg-sand-100 p-4">
      <h4 className="mb-2 text-sm font-semibold text-ink">
        {locale === 'he' ? 'סיכום ההזמנה' : 'Order summary'}
      </h4>
      <dl className="space-y-1.5">
        {config.summary.map((line) => (
          <div key={line.groupId} className="flex items-start justify-between gap-3 text-sm">
            <dt className="text-ink-muted shrink-0">{line.label}</dt>
            <dd className="text-end font-medium text-ink">
              {line.value}
              {line.priceDelta ? (
                <span className="text-clay"> (+{formatPrice(line.priceDelta, locale)})</span>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
