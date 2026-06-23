'use client';

import { useEffect, useState } from 'react';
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
  const prev = () => setActive((i) => (i - 1 + gallery.length) % gallery.length);
  const next = () => setActive((i) => (i + 1) % gallery.length);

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
      <div className="relative overflow-hidden rounded-2xl border border-sand-200 bg-white">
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

        <img src={imageUrl(gallery[active])} alt={name} className="aspect-[4/3] w-full object-cover" />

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
          <img
            src={imageUrl(gallery[active])}
            alt={name}
            className="max-h-[85vh] max-w-full rounded-lg object-contain"
            onClick={(e) => e.stopPropagation()}
          />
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
