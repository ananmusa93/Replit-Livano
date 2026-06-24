import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { getBlogMeta, getBlogList } from '@/lib/server/pages';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { PageHero } from '@/components/pages/page-hero';
import { NewsletterSignup } from '@/components/pages/newsletter-signup';

interface Props {
  params: { locale: Locale };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seo } = await getBlogMeta();
  return {
    title: pick(seo.title, params.locale),
    description: pick(seo.description, params.locale),
    alternates: { canonical: '/blog', languages: { he: '/blog', en: '/en/blog' } },
    openGraph: {
      title: pick(seo.title, params.locale),
      description: pick(seo.description, params.locale),
      type: 'website',
    },
  };
}

export default async function BlogPage({ params }: Props) {
  setRequestLocale(params.locale);
  const locale = params.locale;
  const meta = await getBlogMeta();
  const posts = await getBlogList();

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));

  const featured = posts[0];
  const rest = posts.length > 1 ? posts.slice(1) : posts;

  return (
    <>
      <PageHero
        locale={locale}
        title={pick(meta.hero.title, locale)}
        intro={pick(meta.hero.intro, locale)}
        image={meta.hero.image}
      />

      {/* Featured article */}
      {featured && (
        <section className="py-14 sm:py-20">
          <Container>
            <Link
              href={`/blog/${featured.slug}`}
              className="group grid items-center gap-8 transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 lg:grid-cols-2"
            >
              <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-sand-200">
                <Image
                  src={imageUrl(featured.cover)}
                  alt={pick(featured.title, locale)}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-col gap-3">
                <time className="text-xs text-ink-muted">{fmtDate(featured.date)}</time>
                <h2 className="font-serif text-2xl text-ink transition-colors duration-200 group-hover:text-clay sm:text-3xl">
                  {pick(featured.title, locale)}
                </h2>
                <p className="text-sm leading-relaxed text-ink-muted sm:text-base">
                  {pick(featured.excerpt, locale)}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-clay transition-all duration-200 group-hover:gap-2">
                  {locale === 'he' ? 'קראו עוד' : 'Read more'}
                  <span aria-hidden>{locale === 'he' ? '←' : '→'}</span>
                </span>
              </div>
            </Link>
          </Container>
        </section>
      )}

      {/* Category chips */}
      {meta.categories.length > 0 && (
        <section className="bg-sand-100 py-14 sm:py-20">
          <Container>
            <div className="flex flex-wrap items-center justify-center gap-3">
              {meta.categories.map((c) => (
                <span
                  key={c.id}
                  className="rounded-full border border-sand-300 bg-white px-4 py-1.5 text-sm text-ink-muted transition-all duration-200 hover:border-clay/40 hover:bg-sand-100"
                >
                  {pick(c.name, locale)}
                </span>
              ))}
            </div>

            {/* Blog grid */}
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {rest.map((post) => (
                <Link
                  key={post.id}
                  href={`/blog/${post.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white transition-all duration-200 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <Image
                      src={imageUrl(post.cover)}
                      alt={pick(post.title, locale)}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <time className="text-xs text-ink-muted">{fmtDate(post.date)}</time>
                    <h3 className="font-serif text-lg text-ink group-hover:text-clay">
                      {pick(post.title, locale)}
                    </h3>
                    <p className="line-clamp-2 text-sm text-ink-muted">
                      {pick(post.excerpt, locale)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Newsletter */}
      <section className="bg-sand-100 py-14 sm:py-20">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <SectionHeading
              title={pick(meta.newsletter.heading, locale)}
              subtitle={pick(meta.newsletter.text, locale)}
            />
            <div className="mt-8">
              <NewsletterSignup locale={locale} />
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
