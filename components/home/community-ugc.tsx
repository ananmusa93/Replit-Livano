import { getLocale, getTranslations } from 'next-intl/server';
import { Star } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { buttonClasses } from '@/components/ui/button';
import { StoreImage } from '@/components/ui/store-image';
import { getUgcPreviews } from '@/lib/server/home';
import { headingOverride, blockLimit } from '@/lib/blocks/settings';
import type { Locale } from '@/lib/i18n/routing';

export async function CommunityUgc({ settings }: { settings?: Record<string, unknown> }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.community');
  const items = await getUgcPreviews(blockLimit(settings, 6) ?? 6);

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <h2 className="font-serif text-2xl text-ink sm:text-3xl md:text-4xl">{headingOverride(settings, locale) ?? t('title')}</h2>
          <p className="text-sm text-ink-muted">{t('subtitle')}</p>
        </div>
        <div className="flex snap-x gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((item) => (
            <div
              key={item.id}
              className="relative aspect-[3/4] w-56 flex-shrink-0 snap-start overflow-hidden rounded-2xl sm:w-64"
            >
              <StoreImage path={item.image} alt={item.author} fill sizes="256px" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-4 text-white">
                <span className="text-sm font-medium">@{item.author}</span>
                <span className="flex items-center gap-1 text-xs">
                  <Star size={13} className="fill-clay text-clay" /> {item.rating}.0
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Link href="/community" className={buttonClasses({ variant: 'outline' })}>
            {t('cta')}
          </Link>
        </div>
      </Container>
    </section>
  );
}
