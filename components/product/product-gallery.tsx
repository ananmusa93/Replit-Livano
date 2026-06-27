'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Heart, Search, X } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';
import { imageUrl } from '@/lib/storage';
import { StoreImage } from '@/components/ui/store-image';

export function ProductGallery({
  images,
  saleBadge,
  name,
  locale,
}: {
  images: string[];
  /** Pre-formatted sale badge, e.g. "-25%" or "-₪500" (type-aware, built by the page). */
  saleBadge?: string | null;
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

  // Keyboard focus rings (clay over the image; white over the dark lightbox).
  const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2';
  const focusRingDark = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white';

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
        className="relative aspect-[4/5] touch-pan-y select-none overflow-hidden rounded-2xl border border-sand-200 bg-white sm:aspect-[4/3]"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        {saleBadge && (
          <div className="absolute start-3 top-3 z-10 rounded-md bg-clay px-2.5 py-1 text-xs font-bold text-white sm:start-4 sm:top-4">
            {saleBadge}
          </div>
        )}
        <button
          onClick={() => setLiked((v) => !v)}
          className={`absolute end-3 top-3 z-10 grid h-8 w-8 place-items-center rounded-full bg-white shadow-sm transition-transform duration-150 hover:scale-110 active:scale-95 sm:end-4 sm:top-4 sm:h-10 sm:w-10 ${focusRing}`}
          aria-label={locale === 'he' ? 'שמור' : 'Save'}
        >
          <Heart className={`h-4 w-4 transition-colors sm:h-5 sm:w-5 ${liked ? 'fill-clay text-clay' : 'text-ink'}`} />
        </button>

        <StoreImage
          path={gallery[active]}
          alt={name}
          fill
          priority={active === 0}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
        />

        {gallery.length > 1 && (
          <>
            <button
              onClick={prev}
              className={`absolute start-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow transition-all duration-150 hover:scale-110 hover:bg-white active:scale-95 sm:start-3 sm:h-9 sm:w-9 ${focusRing}`}
              aria-label={locale === 'he' ? 'הקודם' : 'Previous'}
            >
              <PrevIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              onClick={next}
              className={`absolute end-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow transition-all duration-150 hover:scale-110 hover:bg-white active:scale-95 sm:end-3 sm:h-9 sm:w-9 ${focusRing}`}
              aria-label={locale === 'he' ? 'הבא' : 'Next'}
            >
              <NextIcon className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}

        <button
          onClick={() => setZoom(true)}
          className={`absolute bottom-3 start-3 grid h-7 w-7 place-items-center rounded-full bg-white/90 shadow transition-all duration-150 hover:scale-110 hover:bg-white active:scale-95 sm:bottom-4 sm:start-4 sm:h-9 sm:w-9 ${focusRing}`}
          aria-label={locale === 'he' ? 'הגדל' : 'Zoom'}
        >
          <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </button>

        {/* Dots indicator (over image, no pill) */}
        {gallery.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 [filter:drop-shadow(0_1px_2px_rgba(0,0,0,0.35))] sm:bottom-4">
            {gallery.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                aria-label={locale === 'he' ? `תמונה ${i + 1}` : `Go to image ${i + 1}`}
                className={`h-2.5 w-2.5 rounded-full transition-all duration-200 ${focusRing} ${
                  active === i ? 'scale-100 bg-clay' : 'border border-white/90 bg-transparent hover:border-white'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Thumbnails */}
      {gallery.length > 1 && (
        <div className="mt-2 grid grid-cols-5 gap-2 sm:mt-3 sm:gap-3">
          {gallery.map((src, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              aria-label={locale === 'he' ? `תמונה ${i + 1}` : `Image ${i + 1}`}
              className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all duration-150 hover:opacity-90 active:scale-95 ${focusRing} ${
                active === i ? 'border-clay' : 'border-sand-200 hover:border-clay/40'
              }`}
            >
              <StoreImage path={src} alt="" fill sizes="(min-width: 1024px) 10vw, 20vw" className="object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {zoom && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" onClick={() => setZoom(false)}>
          <button
            onClick={() => setZoom(false)}
            className={`absolute end-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-all duration-150 hover:scale-110 hover:bg-white/20 active:scale-95 ${focusRingDark}`}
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
                className={`absolute start-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-all duration-150 hover:scale-110 hover:bg-white/20 active:scale-95 sm:start-4 sm:h-11 sm:w-11 ${focusRingDark}`}
                aria-label={locale === 'he' ? 'הקודם' : 'Previous'}
              >
                <PrevIcon className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                className={`absolute end-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-all duration-150 hover:scale-110 hover:bg-white/20 active:scale-95 sm:end-4 sm:h-11 sm:w-11 ${focusRingDark}`}
                aria-label={locale === 'he' ? 'הבא' : 'Next'}
              >
                <NextIcon className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
