import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { StoreImage } from '@/components/ui/store-image';
import { getCollections, getCollectionsByIds } from '@/lib/server/home';
import { headingOverride, blockLimit, manualIds } from '@/lib/blocks/settings';
import { pick, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

export async function CollectionShowcase({ settings }: { settings?: Record<string, unknown> }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.collections');
  const ids = manualIds(settings);
  const collections = ids ? await getCollectionsByIds(ids) : await getCollections(blockLimit(settings));

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={headingOverride(settings, locale) ?? t('title')} />
        <div className="grid gap-6 md:grid-cols-3">
          {collections.map((collection) => (
            <Link
              key={collection.id}
              href={`/rooms/${collection.slug}`}
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl"
            >
              <StoreImage
                path={collection.image}
                alt={pick(collection.title as LocalizedText, locale)}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <h3 className="font-serif text-2xl">{pick(collection.title as LocalizedText, locale)}</h3>
                <span className="mt-2 inline-block text-sm font-medium text-clay-light underline-offset-4 group-hover:underline">
                  {t('cta')} →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
