import Image from 'next/image';
import { Home, ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { imageUrl } from '@/lib/storage';
import type { Locale } from '@/lib/i18n/routing';

/** Shared hero for all secondary pages: breadcrumb + title (+ intro, + banner). */
export function PageHero({
  locale,
  title,
  intro,
  image,
  parent,
}: {
  locale: Locale;
  title: string;
  intro?: string;
  image?: string;
  parent?: { label: string; href: string };
}) {
  const isRtl = locale === 'he';
  const Chevron = isRtl ? ChevronLeft : ChevronRight;
  const onImage = !!image;

  const crumb = (
    <nav
      className={`flex items-center gap-1.5 text-sm ${onImage ? 'text-white/80' : 'text-ink-muted'}`}
      aria-label="Breadcrumb"
    >
      <Link href="/" className="flex items-center gap-1 transition-colors hover:text-clay">
        <Home className="h-3.5 w-3.5" />
        {isRtl ? 'בית' : 'Home'}
      </Link>
      <Chevron className={`h-3.5 w-3.5 ${onImage ? 'text-white/50' : 'text-sand-400'}`} />
      {parent && (
        <>
          <Link href={parent.href} className="transition-colors hover:text-clay">
            {parent.label}
          </Link>
          <Chevron className={`h-3.5 w-3.5 ${onImage ? 'text-white/50' : 'text-sand-400'}`} />
        </>
      )}
      <span className={`font-medium ${onImage ? 'text-white' : 'text-ink'}`}>{title}</span>
    </nav>
  );

  if (onImage) {
    return (
      <section className="relative overflow-hidden">
        <Image src={imageUrl(image)} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-ink/55" />
        <Container className="relative py-16 sm:py-24">
          {crumb}
          <h1
            className="mt-4 max-w-3xl text-3xl font-bold text-white sm:text-4xl md:text-5xl"
            style={{ fontFamily: 'var(--font-frank)' }}
          >
            {title}
          </h1>
          {intro && <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85">{intro}</p>}
        </Container>
      </section>
    );
  }

  return (
    <section className="border-b border-sand-200 bg-sand-100">
      <Container className="py-10 sm:py-14">
        {crumb}
        <h1
          className="mt-3 max-w-3xl text-3xl font-bold text-ink sm:text-4xl"
          style={{ fontFamily: 'var(--font-frank)' }}
        >
          {title}
        </h1>
        {intro && <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">{intro}</p>}
      </Container>
    </section>
  );
}
