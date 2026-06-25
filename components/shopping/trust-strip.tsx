import { Shield, RefreshCw, Headphones, Award } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';

interface TrustItem {
  icon: React.ReactNode;
  label: { he: string; en: string };
  sub: { he: string; en: string };
}

const ITEMS: TrustItem[] = [
  {
    icon: <Shield size={22} />,
    label: { he: 'תשלום מאובטח', en: 'Secure Payment' },
    sub: { he: 'הצפנת SSL מלאה', en: 'Full SSL encryption' },
  },
  {
    icon: <Award size={22} />,
    label: { he: 'אחריות 2 שנים', en: '2-Year Warranty' },
    sub: { he: 'על כל פריט', en: 'On every item' },
  },
  {
    icon: <Headphones size={22} />,
    label: { he: 'תמיכת לקוחות', en: 'Customer Support' },
    sub: { he: 'ראשון–שישי 9–18', en: 'Sun–Fri 9am–6pm' },
  },
  {
    icon: <RefreshCw size={22} />,
    label: { he: 'החזר תוך 14 יום', en: '14-Day Returns' },
    sub: { he: 'על פריטים סטנדרטיים', en: 'On standard items' },
  },
];

export function TrustStrip({ locale }: { locale: Locale }) {
  const isRtl = locale === 'he';
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {ITEMS.map((item, i) => (
        <div
          key={i}
          className="flex flex-col items-center gap-2 rounded-2xl border border-sand-200 bg-white p-4 text-center shadow-sm"
        >
          <span className="text-clay">{item.icon}</span>
          <p className="text-xs font-semibold text-ink">{isRtl ? item.label.he : item.label.en}</p>
          <p className="text-xs text-ink-muted">{isRtl ? item.sub.he : item.sub.en}</p>
        </div>
      ))}
    </div>
  );
}
