import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { getFaqPage } from '@/lib/server/pages';
import { pick } from '@/lib/utils';
import { Container } from '@/components/ui/container';
import { PageHero } from '@/components/pages/page-hero';
import { FaqAccordion } from '@/components/pages/faq-accordion';

interface Props {
  params: { locale: Locale };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seo } = await getFaqPage();
  return {
    title: pick(seo.title, params.locale),
    description: pick(seo.description, params.locale),
    alternates: { canonical: '/faq', languages: { he: '/faq', en: '/en/faq' } },
    openGraph: {
      title: pick(seo.title, params.locale),
      description: pick(seo.description, params.locale),
      type: 'website',
    },
  };
}

export default async function FaqPage({ params }: Props) {
  setRequestLocale(params.locale);
  const locale = params.locale;
  const data = await getFaqPage();

  return (
    <>
      <PageHero
        locale={locale}
        title={pick(data.hero.title, locale)}
        intro={pick(data.hero.intro, locale)}
      />

      <section className="py-14 sm:py-20">
        <Container className="max-w-3xl">
          <FaqAccordion categories={data.categories} locale={locale} />
        </Container>
      </section>
    </>
  );
}
