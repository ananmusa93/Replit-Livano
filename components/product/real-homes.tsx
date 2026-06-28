'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';
import { imageUrl } from '@/lib/storage';
import { useSiteSettings } from '@/components/providers/settings-provider';

const PER_PAGE = 3;

export function RealHomes({ images, locale }: { images: string[]; locale: Locale }) {
  const settings = useSiteSettings();
  const [page, setPage] = useState(0);
  if (!images.length) return null;

  const pages = Math.ceil(images.length / PER_PAGE);
  const start = page * PER_PAGE;
  const shown = images.slice(start, start + PER_PAGE);
  const ViewAllIcon = locale === 'he' ? ChevronLeft : ChevronRight;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-ink">
          {locale === 'he' ? 'לקוחות אמיתיים, בתים אמיתיים' : 'Real Customers, Real Homes'}
        </h3>
        {settings.social.instagram && (
          <a
            href={settings.social.instagram}
            target="_blank"
            rel="noopener noreferrer"
            className="group/va flex items-center gap-1 rounded text-sm font-medium text-ink-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {locale === 'he' ? 'הצג הכל' : 'View all'}{' '}
            <ViewAllIcon className="h-4 w-4 transition-transform duration-200 group-hover/va:translate-x-0.5 rtl:group-hover/va:-translate-x-0.5" />
          </a>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {shown.map((src, i) => (
          <img
            key={start + i}
            src={imageUrl(src)}
            alt={locale === 'he' ? 'בית של לקוח' : 'Customer home'}
            className="aspect-[4/3] w-full rounded-xl object-cover"
            loading="lazy"
          />
        ))}
      </div>

      {pages > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {Array.from({ length: pages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i)}
              aria-label={locale === 'he' ? `עמוד ${i + 1}` : `Page ${i + 1}`}
              className={`h-1.5 rounded-full transition-[background-color,transform] duration-200 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-1 ${i === page ? 'w-4 bg-emerald-600' : 'w-1.5 bg-sand-300 hover:bg-sand-400'}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
