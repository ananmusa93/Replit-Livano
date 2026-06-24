import { Star } from 'lucide-react';
import type { ProductReview, ReviewSummary } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';

function Stars({ value, size = 'h-4 w-4' }: { value: number; size?: string }) {
  const full = Math.round(value);
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`${size} ${i < full ? 'fill-clay text-clay' : 'fill-sand-300 text-sand-300'}`} />
      ))}
    </div>
  );
}

export function ProductReviews({
  summary,
  reviews,
  locale,
}: {
  summary: ReviewSummary;
  reviews: ProductReview[];
  locale: Locale;
}) {
  const total = summary.total || 1;

  return (
    <section>
      <h3 className="mb-3 font-semibold text-ink">
        {locale === 'he' ? `ביקורות (${summary.total})` : `Reviews (${summary.total})`}
      </h3>

      {/* Score + breakdown */}
      <div className="grid grid-cols-[auto_1fr] gap-6">
        <div>
          <div className="text-5xl font-bold text-ink">{summary.average.toFixed(1)}</div>
          <div className="mt-1">
            <Stars value={summary.average} />
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            {locale === 'he' ? `מבוסס על ${summary.total} ביקורות` : `Based on ${summary.total} reviews`}
          </p>
        </div>
        <div className="space-y-1.5">
          {summary.counts.map((count, idx) => {
            const stars = 5 - idx;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="flex w-6 items-center gap-0.5 text-ink-muted">
                  {stars} <Star className="h-3 w-3 fill-ink-muted text-ink-muted" />
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-100">
                  <div className="h-full rounded-full bg-clay" style={{ width: `${(count / total) * 100}%` }} />
                </div>
                <span className="w-4 text-end text-ink-muted">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Review cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {reviews.map((r) => (
          <div key={r.id} className="rounded-xl border border-sand-200 p-4">
            <p className="font-semibold text-ink">{r.name}</p>
            <div className="mt-1">
              <Stars value={r.rating} size="h-3.5 w-3.5" />
            </div>
            <p className="mt-2 text-sm text-ink-muted">{pick(r.text, locale)}</p>
            {!!r.images?.length && (
              <div className="mt-3 flex gap-2">
                {r.images.slice(0, 3).map((src, i) => (
                  <img
                    key={i}
                    src={imageUrl(src)}
                    alt=""
                    className="h-10 w-10 rounded-md object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
