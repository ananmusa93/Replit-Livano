import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { getBlogPost, getRelatedPosts } from '@/lib/server/pages';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { StoreImage } from '@/components/ui/store-image';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { PageHero } from '@/components/pages/page-hero';

interface Props {
  params: { locale: Locale; slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getBlogPost(params.slug);
  if (!post) return { title: 'Blog' };
  return {
    title: pick(post.title, params.locale),
    description: pick(post.excerpt, params.locale),
    // Honor the admin "Hide from search engines" toggle.
    robots: post.noindex ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: params.locale === 'he' ? `/blog/${params.slug}` : `/en/blog/${params.slug}`,
      languages: { he: `/blog/${params.slug}`, en: `/en/blog/${params.slug}` },
    },
    openGraph: {
      title: pick(post.title, params.locale),
      description: pick(post.excerpt, params.locale),
      images: [imageUrl(post.cover)],
      type: 'article',
    },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  setRequestLocale(params.locale);
  const locale = params.locale;
  const post = await getBlogPost(params.slug);
  if (!post) notFound();

  const related = await getRelatedPosts(params.slug);

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));

  return (
    <>
      <PageHero
        locale={locale}
        parent={{ label: locale === 'he' ? 'הבלוג' : 'Blog', href: '/blog' }}
        title={pick(post.title, locale)}
        image={post.cover}
      />

      {/* Article body */}
      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <p className="text-sm text-ink-muted">
            {[
              fmtDate(post.date),
              pick(post.category, locale),
              post.readMinutes ? `${post.readMinutes}${locale === 'he' ? ' דק׳ קריאה' : ' min read'}` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {post.body.map((p, i) => (
            <p key={i} className="mt-5 text-base leading-relaxed text-ink-muted">
              {pick(p, locale)}
            </p>
          ))}
        </Container>
      </section>

      {/* Related posts */}
      {related.length > 0 && (
        <section className="bg-sand-100 py-14 sm:py-20">
          <Container>
            <SectionHeading title={locale === 'he' ? 'מאמרים נוספים' : 'More articles'} />
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((rel) => (
                <Link
                  key={rel.id}
                  href={`/blog/${rel.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
                >
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <StoreImage
                      path={rel.cover}
                      alt={pick(rel.title, locale)}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-5">
                    <time className="text-xs text-ink-muted">{fmtDate(rel.date)}</time>
                    <h3 className="font-serif text-lg text-ink group-hover:text-clay">
                      {pick(rel.title, locale)}
                    </h3>
                    <p className="line-clamp-2 text-sm text-ink-muted">{pick(rel.excerpt, locale)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
