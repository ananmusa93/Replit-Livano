'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';

export function ProductGallery({
  images,
  alt,
  locale,
}: {
  images: string[];
  alt: string;
  locale: Locale;
}) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const isRtl = locale === 'he';
  const safe = images.length ? images : [''];

  const go = (dir: number) => setActive((i) => (i + dir + safe.length) % safe.length);

  return (
    <div className="flex flex-col gap-3">
      {/* Main image */}
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-sand-100 group">
        <img src={safe[active]} alt={alt} className="h-full w-full object-cover" />
        <button
          onClick={() => setZoom(true)}
          className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:text-clay transition-colors"
          aria-label="Zoom"
        >
          <ZoomIn size={16} />
        </button>
        {safe.length > 1 && (
          <>
            <button onClick={() => go(-1)} className="absolute start-3 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
              {isRtl ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>
            <button onClick={() => go(1)} className="absolute end-3 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm opacity-0 group-hover:opacity-100 transition-opacity">
              {isRtl ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {safe.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {safe.map((src, i) => (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={`relative aspect-square w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-colors ${
                i === active ? 'border-clay' : 'border-transparent'
              }`}
            >
              <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {/* Zoom lightbox */}
      {zoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 p-4" onClick={() => setZoom(false)}>
          <button className="absolute end-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink" onClick={() => setZoom(false)}>
            <X size={18} />
          </button>
          <img src={safe[active]} alt={alt} className="max-h-[90vh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}
