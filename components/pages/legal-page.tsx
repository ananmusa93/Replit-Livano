import { Container } from '@/components/ui/container';
import { PageHero } from './page-hero';
import { Prose } from './prose';
import { CtaBand } from './cta-band';
import type { LegalPageData } from '@/lib/data/pages';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

/** Shared template for content/legal pages (Returns, Shipping, Terms, Privacy, Warranty). */
export function LegalPage({ data, locale }: { data: LegalPageData; locale: Locale }) {
  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(iso));

  return (
    <>
      <PageHero
        locale={locale}
        title={pick(data.hero.title, locale)}
        intro={data.hero.intro ? pick(data.hero.intro, locale) : undefined}
        image={data.hero.image}
      />

      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          {data.updated && (
            <p className="mb-8 text-xs text-ink-muted">
              {(locale === 'he' ? 'עודכן לאחרונה: ' : 'Last updated: ') + fmtDate(data.updated)}
            </p>
          )}
          <Prose sections={data.sections} locale={locale} />
        </Container>
      </section>

      {data.support && <CtaBand data={data.support} locale={locale} />}
    </>
  );
}
