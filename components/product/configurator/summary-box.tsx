import { Pencil } from 'lucide-react';
import type { ComputedConfig } from '@/lib/configurator/engine';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, type DiscountType } from '@/lib/utils';

function SummaryRow({ label, value, price }: { label: string; value: string; price: string }) {
  return (
    <div className="grid grid-cols-[auto_1fr_auto] items-baseline gap-3">
      <span className="text-ink">{label}</span>
      <span className="text-end text-ink-muted">{value}</span>
      <span className="w-24 text-end font-medium text-ink">{price}</span>
    </div>
  );
}

export function SummaryBox({
  config,
  discount,
  locale,
  onEdit,
}: {
  config: ComputedConfig;
  /** Resolved discount (type + value) for the discount-line label; null = none. */
  discount?: { type: DiscountType; value: number } | null;
  locale: Locale;
  onEdit?: () => void;
}) {
  // Label the discount line by type: "Discount (25%)" for a percentage,
  // plain "Discount" for a fixed ₪ amount (the amount is shown on the right).
  const discountLabel =
    discount?.type === 'percentage'
      ? locale === 'he'
        ? `הנחה (${discount.value}%)`
        : `Discount (${discount.value}%)`
      : locale === 'he'
        ? 'הנחה'
        : 'Discount';
  return (
    <div className="rounded-2xl bg-emerald-50 p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-ink">{locale === 'he' ? 'סיכום' : 'Summary'}</h3>
        {onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-1 text-sm font-medium text-ink transition-colors hover:text-emerald-700"
          >
            {locale === 'he' ? 'עריכה' : 'Edit'} <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-4 space-y-2 text-sm">
        {config.summary.map((line) => (
          <SummaryRow
            key={line.groupId}
            label={line.label}
            value={line.value}
            price={line.priceDelta > 0 ? `+${formatPrice(line.priceDelta, locale)}` : formatPrice(0, locale)}
          />
        ))}
      </div>

      <div className="my-4 border-t border-dashed border-emerald-600/30" />

      {config.priceOnRequest ? (
        <div className="flex flex-col gap-1 border-t border-emerald-600/20 pt-3">
          <div className="flex items-center justify-between">
            <span className="text-xl font-bold text-ink">{locale === 'he' ? 'סה״כ' : 'Total'}</span>
            <span className="text-base font-semibold text-clay">
              {locale === 'he' ? 'מחיר לפי בקשה' : 'Price on request'}
            </span>
          </div>
          <p className="text-xs text-ink-muted">
            {locale === 'he'
              ? 'מידה מותאמת אישית — נחזור אליך עם הצעת מחיר.'
              : 'Custom size — our team will quote you.'}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-ink">{locale === 'he' ? 'סכום ביניים' : 'Subtotal'}</span>
              <span className="font-semibold text-ink">{formatPrice(config.subtotal, locale)}</span>
            </div>
            {!!discount && config.discount > 0 && (
              <div className="flex justify-between">
                <span className="text-ink">{discountLabel}</span>
                <span className="font-semibold text-ink">−{formatPrice(config.discount, locale)}</span>
              </div>
            )}
          </div>

          <div className="mt-3 flex items-end justify-between border-t border-emerald-600/20 pt-3">
            <span className="text-xl font-bold text-ink">{locale === 'he' ? 'סה״כ' : 'Total'}</span>
            <span className="text-xl font-semibold text-ink">{formatPrice(config.total, locale)}</span>
          </div>
        </>
      )}
    </div>
  );
}
