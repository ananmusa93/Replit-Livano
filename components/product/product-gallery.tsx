'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Search, X } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';
import { imageUrl } from '@/lib/storage';

export function ProductGallery({
  images,
  discountPct,
  name,
  locale,
}: {
  images: string[];
  discountPct?: number | null;
  name: string;
  locale: Locale;
}) {
  const [active, setActive] = useState(0);
  const [liked, setLiked] = useState(false);
  const [zoom, setZoom] = useState(false);

  const gallery = images.length ? images : [''];
  const activeSrc = imageUrl(gallery[active]);
  const prev = () => setActive((i) => (i - 1 + gallery.length) % gallery.length);
  const next = () => setActive((i) => (i + 1) % gallery.length);

  // Touch swipe (physical: swipe left → next, swipe right → prev)
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef(0);
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };
  const onTouchEnd = () => {
    if (Math.abs(touchDeltaX.current) > 40) (touchDeltaX.current < 0 ? next : prev)();
    touchStartX.current = null;
    touchDeltaX.current = 0;
  };

  // Arrows sit on logical start/end edges; flip the icon by locale so each points outward.
  const isRtl = locale === 'he';
  const PrevIcon = isRtl ? ChevronRight : ChevronLeft;
  const NextIcon = isRtl ? ChevronLeft : ChevronRight;

  useEffect(() => {
    if (!zoom) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoom(false);
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [zoom]);

  return (
    <div>
      {/* Main image */}
      <div
        className="relative touch-pan-y select-none overflow-hidden rounded-2xl border border-sand-200 bg-white"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {!!discountPct && (
          <div className="absolute start-4 top-4 z-10 rounded-md bg-clay px-2.5 py-1 text-xs font-bold text-white">
            -{discountPct}%
          </div>
        )}
        <button
          onClick={() => setLiked((v) => !v)}
          className="absolute end-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white shadow-sm transition hover:scale-105"
          aria-label={locale === 'he' ? 'שמור' : 'Save'}
        >
          <Heart className={`h-5 w-5 ${liked ? 'fill-clay text-clay' : 'text-ink'}`} />
        </button>

        {activeSrc ? (
          <img src={activeSrc} alt={name} className="aspect-[4/3] w-full object-cover" />
        ) : (
          <div className="aspect-[4/3] w-full bg-sand-100" />
        )}

        {gallery.length > 1 && (
          <>
            <button
              onClick={prev}
              className="absolute start-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"
              aria-label={locale === 'he' ? 'הקודם' : 'Previous'}
            >
              <PrevIcon className="h-5 w-5" />
            </button>
            <button
              onClick={next}
              className="absolute end-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"
              aria-label={locale === 'he' ? 'הבא' : 'Next'}
            >
              <NextIcon className="h-5 w-5" />
            </button>
          </>
        )}

        <button
          onClick={() => setZoom(true)}
          className="absolute bottom-4 start-4 grid h-9 w-9 place-items-center rounded-full bg-white/90 shadow hover:bg-white"
          aria-label={locale === 'he' ? 'הגדל' : 'Zoom'}
        >
          <Search className="h-4 w-4" />
        </button>

        {/* Dots indicator */}
        {gallery.length > 1 && (
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1.5 shadow">
            {gallery.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                aria-label={locale === 'he' ? `תמונה ${i + 1}` : `Go to image ${i + 1}`}
                className={`rounded-full transition-all ${
                  active === i ? 'h-2 w-2 bg-clay' : 'h-1.5 w-1.5 bg-ink-muted/40 hover:bg-ink-muted/70'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {gallery.length > 1 && (
        <div className="mt-3 grid grid-cols-5 gap-3">
          {gallery.map((src, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`overflow-hidden rounded-xl border-2 transition ${
                active === i ? 'border-clay' : 'border-sand-200 hover:border-sand-400'
              }`}
            >
              <img src={imageUrl(src)} alt="" className="aspect-square w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {zoom && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" onClick={() => setZoom(false)}>
          <button
            onClick={() => setZoom(false)}
            className="absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label={locale === 'he' ? 'סגור' : 'Close'}
          >
            <X className="h-5 w-5" />
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            className="touch-pan-y select-none"
          >
            {activeSrc && (
              <img
                src={activeSrc}
                alt={name}
                className="max-h-[85vh] max-w-full rounded-lg object-contain"
              />
            )}
          </div>
          {gallery.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                className="absolute start-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label={locale === 'he' ? 'הקודם' : 'Previous'}
              >
                <PrevIcon className="h-6 w-6" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                className="absolute end-4 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
                aria-label={locale === 'he' ? 'הבא' : 'Next'}
              >
                <NextIcon className="h-6 w-6" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
