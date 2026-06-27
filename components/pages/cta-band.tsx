import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { buttonClasses } from '@/components/ui/button';
import type { CtaData } from '@/lib/data/pages';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';

export function CtaBand({ data, locale }: { data: CtaData; locale: Locale }) {
  // Guard the PICKED string, not the object — an admin-saved blank {he:'',en:''}
  // is truthy and would otherwise render an empty paragraph.
  const text = data.text ? pick(data.text, locale) : '';
  return (
    <section className="py-14 sm:py-20">
      <Container>
        <div className="rounded-3xl bg-ink px-6 py-12 text-center sm:px-12 sm:py-16">
          <h2 className="font-serif text-2xl text-white sm:text-3xl md:text-4xl">{pick(data.heading, locale)}</h2>
          {text && <p className="mx-auto mt-3 max-w-xl text-sm text-sand-100/80">{text}</p>}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            {data.buttons.map((b, i) => (
              <Link
                key={i}
                href={b.href}
                className={buttonClasses({
                  variant: b.variant === 'outline' ? 'outline' : 'primary',
                  size: 'lg',
                  className:
                    b.variant === 'outline'
                      ? 'border-white/30 text-white hover:bg-white hover:text-ink'
                      : undefined,
                })}
              >
                {pick(b.label, locale)}
              </Link>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}
