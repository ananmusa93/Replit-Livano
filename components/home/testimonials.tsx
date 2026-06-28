import { getLocale, getTranslations } from 'next-intl/server';
import { Quote } from 'lucide-react';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { Rating } from '@/components/ui/rating';
import { getTestimonials } from '@/lib/server/home';
import { headingOverride, blockLimit } from '@/lib/blocks/settings';
import { pick, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

export async function Testimonials({ settings }: { settings?: Record<string, unknown> }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.testimonials');
  const testimonials = await getTestimonials(blockLimit(settings));

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={headingOverride(settings, locale) ?? t('title')} />
        <div className="flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-3 md:overflow-visible">
          {testimonials.map((item) => (
            <figure
              key={item.id}
              className="min-w-[80%] snap-start rounded-2xl border border-sand-300 bg-white p-6 sm:min-w-[60%] md:min-w-0"
            >
              <Quote className="mb-3 text-clay" size={26} />
              <blockquote className="text-ink-light leading-relaxed">
                {pick(item.body as LocalizedText, locale)}
              </blockquote>
              <figcaption className="mt-4 flex items-center justify-between">
                <span className="font-medium text-ink">{item.author}</span>
                <Rating value={item.rating} />
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  );
}
