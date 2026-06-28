import { getLocale, getTranslations } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { StoreImage } from '@/components/ui/store-image';
import { getBlogPosts } from '@/lib/server/home';
import { headingOverride, blockLimit } from '@/lib/blocks/settings';
import { pick, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

export async function BlogPreview({ settings }: { settings?: Record<string, unknown> }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.blog');
  const limit = blockLimit(settings, 3) ?? 3;
  const posts = await getBlogPosts(limit);

  const fmtDate = (iso: string) =>
    new Intl.DateTimeFormat(locale === 'he' ? 'he-IL' : 'en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));

  return (
    <section className="bg-sand-100 py-14 sm:py-20">
      <Container>
        <SectionHeading title={headingOverride(settings, locale) ?? t('title')} subtitle={t('subtitle')} />
        <div className="grid gap-6 md:grid-cols-3">
          {posts.slice(0, limit).map((post) => (
            <Link
              key={post.id}
              href={`/blog/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-sand-300 bg-white"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <StoreImage
                  path={post.cover}
                  alt={pick(post.title as LocalizedText, locale)}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <time className="text-xs text-ink-muted">{fmtDate(post.date)}</time>
                <h3 className="font-serif text-lg text-ink group-hover:text-clay">
                  {pick(post.title as LocalizedText, locale)}
                </h3>
                <p className="line-clamp-2 text-sm text-ink-muted">
                  {pick(post.excerpt as LocalizedText, locale)}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
