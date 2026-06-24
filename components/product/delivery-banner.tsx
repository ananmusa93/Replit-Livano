import { Truck } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';

/** "Order today and receive it by …" banner with a computed delivery window. */
export function DeliveryBanner({
  productionDays = [7, 14],
  locale,
}: {
  productionDays?: [number, number];
  locale: Locale;
}) {
  const [min, max] = productionDays;
  const now = new Date();
  const from = new Date(now.getTime() + min * 86400000);
  const to = new Date(now.getTime() + max * 86400000);

  const fmt = (d: Date) =>
    new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', {
      day: 'numeric',
      month: 'short',
    }).format(d);

  const deliveryWindow = `${fmt(from)} – ${fmt(to)} ${to.getFullYear()}`;

  return (
    <div className="flex items-start gap-3 rounded-xl bg-clay/10 p-4">
      <Truck className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
      <div className="text-sm">
        <p className="font-medium text-ink">
          {locale === 'he'
            ? `הזמינו היום וקבלו עד ${deliveryWindow}`
            : `Order today and you will receive it by ${deliveryWindow}`}
        </p>
        <p className="text-ink-muted">
          {locale === 'he' ? `(זמן ייצור: ${min}–${max} ימים)` : `(Production time: ${min}–${max} days)`}
        </p>
      </div>
    </div>
  );
}
