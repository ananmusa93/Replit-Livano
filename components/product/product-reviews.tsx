'use client';

import { useEffect, useState } from 'react';
import { Star, ChevronDown, Pencil, X, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import type { ProductReview } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { submitReviewAction } from '@/app/[locale]/product/[slug]/actions';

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
  reviews,
  locale,
  productId,
}: {
  reviews: ProductReview[];
  locale: Locale;
  productId: string;
}) {
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  // Open + scroll when the header rating link targets #reviews-section.
  useEffect(() => {
    const openIfHash = () => {
      if (window.location.hash === '#reviews-section') setOpen(true);
    };
    openIfHash();
    window.addEventListener('hashchange', openIfHash);
    return () => window.removeEventListener('hashchange', openIfHash);
  }, []);

  const total = reviews.length;
  const average = total ? reviews.reduce((s, r) => s + r.rating, 0) / total : 0;
  const counts = [5, 4, 3, 2, 1].map((stars) => reviews.filter((r) => Math.round(r.rating) === stars).length);
  const shown = showAll ? reviews : reviews.slice(0, 3);

  return (
    <section id="reviews-section" className="scroll-mt-6">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between rounded-xl border border-sand-200 bg-white px-4 py-3 text-start transition-colors hover:border-sand-300 hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <div className="flex items-center gap-3">
          <h3 className="font-semibold text-ink">{locale === 'he' ? `ביקורות (${total})` : `Reviews (${total})`}</h3>
          <div className="flex items-center gap-1">
            <Stars value={average} size="h-3.5 w-3.5" />
            <span className="text-xs text-ink-muted">{average.toFixed(1)}</span>
          </div>
        </div>
        <ChevronDown className={`h-5 w-5 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="mt-4 space-y-6">
          {/* Score + breakdown */}
          <div className="grid grid-cols-[auto_1fr] gap-6">
            <div>
              <div className="text-5xl font-bold text-ink">{average.toFixed(1)}</div>
              <div className="mt-1">
                <Stars value={average} />
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                {locale === 'he' ? `מבוסס על ${total} ביקורות` : `Based on ${total} reviews`}
              </p>
            </div>
            <div className="space-y-1.5">
              {counts.map((count, idx) => {
                const stars = 5 - idx;
                return (
                  <div key={stars} className="flex items-center gap-3 text-xs">
                    <span className="flex w-6 items-center gap-0.5 text-ink-muted">
                      {stars} <Star className="h-3 w-3 fill-ink-muted text-ink-muted" />
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-100">
                      <div className="h-full rounded-full bg-clay" style={{ width: `${total ? (count / total) * 100 : 0}%` }} />
                    </div>
                    <span className="w-4 text-end text-ink-muted">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Count + Add review */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              {total === 0
                ? locale === 'he'
                  ? 'היו הראשונים לכתוב ביקורת'
                  : 'Be the first to write a review'
                : locale === 'he'
                  ? `מציג ${Math.min(showAll ? total : 3, total)} מתוך ${total} ביקורות`
                  : `Showing ${Math.min(showAll ? total : 3, total)} of ${total} reviews`}
            </p>
            <button
              type="button"
              onClick={() => setFormOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-clay px-4 py-2 text-sm font-semibold text-white transition-all duration-200 hover:bg-clay-dark hover:shadow-md active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              <Pencil className="h-4 w-4" /> {locale === 'he' ? 'הוסף ביקורת' : 'Add Review'}
            </button>
          </div>

          {/* Cards */}
          {shown.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {shown.map((r) => (
                <div key={r.id} className="rounded-xl border border-sand-200 p-4">
                  <p className="font-semibold text-ink">{r.name}</p>
                  {r.city && <p className="text-xs text-ink-muted">{r.city}</p>}
                  <div className="mt-1">
                    <Stars value={r.rating} size="h-3.5 w-3.5" />
                  </div>
                  <p className="mt-2 text-sm text-ink-muted">{pick(r.text, locale)}</p>
                  {!!r.images?.length && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.images.map((m, i) => (
                        <img key={i} src={imageUrl(m)} alt="" className="h-12 w-12 rounded object-cover" />
                      ))}
                    </div>
                  )}
                  {!!r.media?.length && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {r.media.map((m, i) =>
                        m.type === 'video' ? (
                          <video key={i} src={imageUrl(m.url)} controls playsInline className="h-16 w-24 rounded object-cover" />
                        ) : (
                          <img key={i} src={imageUrl(m.url)} alt="" className="h-16 w-16 rounded object-cover" />
                        ),
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {total > 3 && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-sand-200 px-5 py-2 text-sm font-semibold text-ink transition-all duration-200 hover:border-sand-400 hover:bg-sand-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                {showAll ? (locale === 'he' ? 'הצג פחות' : 'Show less') : locale === 'he' ? 'הצג עוד' : 'Show more'}
                <ChevronDown className={`h-4 w-4 transition-transform ${showAll ? 'rotate-180' : ''}`} />
              </button>
            </div>
          )}
        </div>
      )}

      {formOpen && <ReviewForm productId={productId} locale={locale} onClose={() => setFormOpen(false)} />}
    </section>
  );
}

function ReviewForm({
  productId,
  locale,
  onClose,
}: {
  productId: string;
  locale: Locale;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [rating, setRating] = useState(5);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const submit = async () => {
    if (!name.trim()) return setError(locale === 'he' ? 'יש להזין שם' : 'Name is required');
    if (!city.trim()) return setError(locale === 'he' ? 'יש להזין עיר' : 'City is required');
    if (!text.trim()) return setError(locale === 'he' ? 'יש לכתוב ביקורת' : 'Please write your review');
    setError('');
    setLoading(true);
    const res = await submitReviewAction({
      productId,
      name: name.trim(),
      email: email.trim() || undefined,
      city: city.trim(),
      rating,
      text: text.trim(),
    });
    setLoading(false);
    if (res.ok) {
      setDone(true);
      toast.success(locale === 'he' ? 'תודה! הביקורת תופיע לאחר אישור.' : 'Thank you! Your review will appear after approval.');
    } else {
      setError(res.error);
    }
  };

  const inputClass =
    'w-full rounded-xl border border-sand-300 bg-white px-4 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-clay';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/70 p-3 backdrop-blur-sm sm:p-6" onClick={onClose}>
      <div
        className="flex max-h-[94vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-sand-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-sand-200 px-5 py-4">
          <h3 className="text-lg font-bold text-ink">{locale === 'he' ? 'הוספת ביקורת' : 'Add a Review'}</h3>
          <button
            onClick={onClose}
            aria-label={locale === 'he' ? 'סגור' : 'Close'}
            className="grid h-9 w-9 place-items-center rounded-full border border-sand-200 text-ink-muted transition-all duration-200 hover:rotate-90 hover:bg-sand-100 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-4 px-5 py-12 text-center">
            <CheckCircle2 className="h-14 w-14 text-emerald-500" />
            <div className="space-y-1">
              <p className="text-lg font-bold text-ink">{locale === 'he' ? 'תודה על הביקורת!' : 'Thanks for your review!'}</p>
              <p className="max-w-xs text-sm text-ink-muted">
                {locale === 'he'
                  ? 'הביקורת שלך התקבלה ותפורסם לאחר בדיקה קצרה.'
                  : 'Your review was received and will be published after a quick review.'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="rounded-xl bg-clay px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              {locale === 'he' ? 'סגירה' : 'Close'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Rating */}
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  {locale === 'he' ? 'דירוג' : 'Rating'} <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      onMouseEnter={() => setHover(n)}
                      aria-label={`${n} ${locale === 'he' ? 'כוכבים' : 'stars'}`}
                      className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                    >
                      <Star className={`h-7 w-7 transition-colors ${n <= (hover || rating) ? 'fill-clay text-clay' : 'fill-sand-300 text-sand-300'}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  {locale === 'he' ? 'שם' : 'Name'} <span className="text-red-500">*</span>
                </label>
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className={inputClass} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  {locale === 'he' ? 'אימייל' : 'Email'}{' '}
                  <span className="text-xs font-normal text-ink-muted">({locale === 'he' ? 'אופציונלי' : 'optional'})</span>
                </label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} className={inputClass} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  {locale === 'he' ? 'עיר' : 'City'} <span className="text-red-500">*</span>
                </label>
                <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} className={inputClass} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-ink">
                  {locale === 'he' ? 'הביקורת שלך' : 'Your Review'} <span className="text-red-500">*</span>
                </label>
                <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} className={`resize-none ${inputClass}`} />
              </div>
              {error && <p className="text-sm font-medium text-red-500">{error}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-sand-200 bg-sand-100/60 px-5 py-4">
              <button
                onClick={onClose}
                disabled={loading}
                className="rounded-xl border border-sand-200 bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-all duration-200 hover:bg-sand-100 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-50"
              >
                {locale === 'he' ? 'ביטול' : 'Cancel'}
              </button>
              <button
                onClick={submit}
                disabled={loading}
                className="rounded-xl bg-clay px-6 py-2.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-clay-dark hover:shadow-md active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-50"
              >
                {loading ? (locale === 'he' ? 'שולח…' : 'Submitting…') : locale === 'he' ? 'שליחת ביקורת' : 'Submit Review'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
