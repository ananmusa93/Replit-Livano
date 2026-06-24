import { Check } from 'lucide-react';
import type { ContentSection } from '@/lib/data/pages';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

/** Renders rich content sections (heading + paragraphs + bullet lists). */
export function Prose({ sections, locale }: { sections: ContentSection[]; locale: Locale }) {
  return (
    <div className="space-y-10">
      {sections.map((s, i) => (
        <div key={i}>
          {s.heading && (
            <h2 className="font-serif text-xl text-ink sm:text-2xl">{pick(s.heading, locale)}</h2>
          )}
          {s.body?.map((p, j) => (
            <p key={j} className="mt-3 text-sm leading-relaxed text-ink-muted sm:text-base">
              {pick(p, locale)}
            </p>
          ))}
          {s.bullets && (
            <ul className="mt-4 space-y-2.5">
              {s.bullets.map((b, k) => (
                <li key={k} className="flex items-start gap-2.5 text-sm text-ink-muted sm:text-base">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-clay/10 text-clay">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                  {pick(b, locale)}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}
