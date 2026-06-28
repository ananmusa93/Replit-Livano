'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { buttonClasses } from '@/components/ui/button';
import { StoreImage } from '@/components/ui/store-image';
import { cn } from '@/lib/utils';

export type HeroSlideView = {
  id: string;
  image: string;
  headline: string;
  subhead: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
};

const HEIGHTS: Record<string, string> = {
  compact: 'h-[50vh] min-h-[360px]',
  standard: 'h-[70vh] min-h-[460px]',
  full: 'h-[100svh] min-h-[560px]',
};
const OVERLAYS: Record<string, string> = {
  none: '',
  light: 'bg-gradient-to-t from-ink/50 to-transparent',
  medium: 'bg-gradient-to-t from-ink/70 via-ink/30 to-transparent',
  strong: 'bg-gradient-to-t from-ink/85 via-ink/50 to-transparent',
};

export function Hero({
  slides,
  settings,
}: {
  slides: HeroSlideView[];
  settings?: { height?: string; overlay?: string };
}) {
  const [index, setIndex] = useState(0);
  const count = slides.length;
  // Defaults reproduce the original hero (standard height + medium overlay) → no change
  // for the default home; the builder's Settings tab adjusts them.
  const heightCls = HEIGHTS[settings?.height ?? 'standard'] ?? HEIGHTS.standard;
  const overlayCls = OVERLAYS[settings?.overlay ?? 'medium'] ?? OVERLAYS.medium;

  useEffect(() => {
    if (count <= 1) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(id);
  }, [count]);

  if (!count) return null;

  return (
    <section className={cn('relative w-full overflow-hidden bg-ink', heightCls)}>
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          className={cn(
            'absolute inset-0 transition-opacity duration-700',
            i === index ? 'opacity-100' : 'opacity-0',
          )}
          aria-hidden={i !== index}
        >
          <StoreImage
            path={slide.image}
            alt={slide.headline}
            fill
            priority={i === 0}
            sizes="100vw"
            className="object-cover"
          />
          {overlayCls && <div className={cn('absolute inset-0', overlayCls)} />}
        </div>
      ))}

      <div className="container relative mx-auto flex h-full flex-col items-start justify-center gap-5 text-start">
        <div className="max-w-xl space-y-4">
          <h1 className="font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl md:text-5xl">
            {slides[index].headline}
          </h1>
          <p className="text-base text-white/85 sm:text-lg">{slides[index].subhead}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link href={slides[index].primary.href} className={buttonClasses({ variant: 'primary', size: 'lg' })}>
              {slides[index].primary.label}
            </Link>
            {slides[index].secondary && (
              <Link
                href={slides[index].secondary!.href}
                className={buttonClasses({ variant: 'outline', size: 'lg', className: 'border-white/40 text-white hover:bg-white hover:text-ink' })}
              >
                {slides[index].secondary!.label}
              </Link>
            )}
          </div>
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous"
            onClick={() => setIndex((i) => (i - 1 + count) % count)}
            className="absolute start-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink hover:bg-white"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => setIndex((i) => (i + 1) % count)}
            className="absolute end-4 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink hover:bg-white"
          >
            <ChevronRight size={20} />
          </button>
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setIndex(i)}
                className={cn('h-2 rounded-full transition-all', i === index ? 'w-6 bg-white' : 'w-2 bg-white/50')}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
