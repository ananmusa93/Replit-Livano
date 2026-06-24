import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { getAboutPage } from '@/lib/server/pages';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { PageHero } from '@/components/pages/page-hero';
import { FeatureGrid } from '@/components/pages/feature-grid';
import { CtaBand } from '@/components/pages/cta-band';

interface Props {
  params: { locale: Locale };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seo } = await getAboutPage();
  return {
    title: pick(seo.title, params.locale),
    description: pick(seo.description, params.locale),
    alternates: { canonical: '/about', languages: { he: '/about', en: '/en/about' } },
    openGraph: {
      title: pick(seo.title, params.locale),
      description: pick(seo.description, params.locale),
      type: 'website',
    },
  };
}

export default async function AboutPage({ params }: Props) {
  setRequestLocale(params.locale);
  const locale = params.locale;
  const data = await getAboutPage();

  return (
    <>
      <PageHero
        locale={locale}
        title={pick(data.hero.title, locale)}
        intro={data.hero.intro ? pick(data.hero.intro, locale) : undefined}
        image={data.hero.image}
      />

      {/* Our Story */}
      <section className="py-14 sm:py-20">
        <Container>
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <h2 className="font-serif text-2xl text-ink sm:text-3xl md:text-4xl">{pick(data.story.heading, locale)}</h2>
              {data.story.body.map((p, i) => (
                <p key={i} className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-base">
                  {pick(p, locale)}
                </p>
              ))}
            </div>
            {data.story.image && (
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-sand-200">
                <Image
                  src={imageUrl(data.story.image)}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* Our Values */}
      <section className="bg-sand-100 py-14 sm:py-20">
        <Container>
          <SectionHeading title={pick(data.values.heading, locale)} />
          <FeatureGrid cards={data.values.cards} locale={locale} />
        </Container>
      </section>

      {/* Why Choose Livano */}
      <section className="py-14 sm:py-20">
        <Container>
          <SectionHeading title={pick(data.whyChoose.heading, locale)} />
          <FeatureGrid cards={data.whyChoose.cards} locale={locale} />
        </Container>
      </section>

      <CtaBand data={data.cta} locale={locale} />
    </>
  );
}
