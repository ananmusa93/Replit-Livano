import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';
import { getContactPage } from '@/lib/server/pages';
import { pick } from '@/lib/utils';
import { Container } from '@/components/ui/container';
import { PageHero } from '@/components/pages/page-hero';
import { ContactForm } from '@/components/pages/contact-form';
import { siteConfig } from '@/lib/config/site';

interface Props {
  params: { locale: Locale };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seo } = await getContactPage();
  return {
    title: pick(seo.title, params.locale),
    description: pick(seo.description, params.locale),
    alternates: { canonical: '/contact', languages: { he: '/contact', en: '/en/contact' } },
    openGraph: {
      title: pick(seo.title, params.locale),
      description: pick(seo.description, params.locale),
      type: 'website',
    },
  };
}

export default async function ContactPage({ params }: Props) {
  setRequestLocale(params.locale);
  const locale = params.locale;
  const data = await getContactPage();

  return (
    <>
      <PageHero
        locale={locale}
        title={pick(data.hero.title, locale)}
        intro={data.hero.intro ? pick(data.hero.intro, locale) : undefined}
      />

      <section className="py-14 sm:py-20">
        <Container>
          <div className="grid gap-10 lg:grid-cols-2">
            {/* LEFT: message form */}
            <div>
              <h2 className="font-serif text-2xl text-ink sm:text-3xl">
                {locale === 'he' ? 'שלחו לנו הודעה' : 'Send us a message'}
              </h2>
              <div className="mt-6">
                <ContactForm subjects={data.subjects} email={siteConfig.email} locale={locale} />
              </div>
            </div>

            {/* RIGHT: details, hours, location, CTA */}
            <div className="space-y-6">
              {/* (a) Contact details */}
              <div className="rounded-2xl border border-sand-200 bg-white p-6">
                <h3 className="font-serif text-xl text-ink">
                  {locale === 'he' ? 'פרטי יצירת קשר' : 'Contact details'}
                </h3>
                <div className="mt-5 space-y-4">
                  <a
                    href={`tel:${siteConfig.phone}`}
                    dir="ltr"
                    className="group flex items-center gap-3 text-sm text-ink transition-colors duration-200 hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay/10 text-clay">
                      <Phone className="h-5 w-5" />
                    </span>
                    <span>{siteConfig.phone}</span>
                  </a>
                  <a
                    href={`mailto:${siteConfig.email}`}
                    className="group flex items-center gap-3 text-sm text-ink transition-colors duration-200 hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay/10 text-clay">
                      <Mail className="h-5 w-5" />
                    </span>
                    <span>{siteConfig.email}</span>
                  </a>
                  <a
                    href={`https://wa.me/${siteConfig.whatsapp}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 text-sm text-ink transition-colors duration-200 hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay/10 text-clay">
                      <MessageCircle className="h-5 w-5" />
                    </span>
                    <span>{locale === 'he' ? 'וואטסאפ' : 'WhatsApp'}</span>
                  </a>
                </div>
              </div>

              {/* (b) Business hours */}
              <div className="rounded-2xl border border-sand-200 bg-white p-6">
                <h3 className="font-serif text-xl text-ink">
                  {locale === 'he' ? 'שעות פעילות' : 'Business hours'}
                </h3>
                <dl className="mt-5 space-y-3">
                  {data.hours.map((row, i) => (
                    <div key={i} className="flex justify-between gap-4 text-sm">
                      <dt className="text-ink">{pick(row.day, locale)}</dt>
                      <dd className="text-ink-muted">{pick(row.time, locale)}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {/* (c) Location */}
              <div className="rounded-2xl border border-sand-200 bg-white p-6">
                <h3 className="font-serif text-xl text-ink">
                  {locale === 'he' ? 'מיקום' : 'Location'}
                </h3>
                <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-sand-300 bg-sand-100 p-5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-clay/10 text-clay">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <span className="text-sm text-ink">{pick(siteConfig.location, locale)}</span>
                </div>
                <p className="mt-3 text-xs text-ink-muted">
                  {locale === 'he' ? 'מבוסס בישראל' : 'Based in Israel'}
                </p>
              </div>

              {/* (d) WhatsApp CTA */}
              <a
                href={`https://wa.me/${siteConfig.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 py-3 text-sm font-medium text-white transition-all duration-200 hover:brightness-95 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <MessageCircle className="h-5 w-5" />
                <span>{locale === 'he' ? 'דברו איתנו בוואטסאפ' : 'Chat with us on WhatsApp'}</span>
              </a>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
