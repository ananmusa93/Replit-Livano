import { getLocale, getTranslations } from 'next-intl/server';
import { Instagram } from 'lucide-react';
import { Container } from '@/components/ui/container';
import { StoreImage } from '@/components/ui/store-image';
import { getInstagramPosts } from '@/lib/server/home';
import { getSiteSettings } from '@/lib/server/settings';
import { headingOverride, blockLimit } from '@/lib/blocks/settings';
import type { Locale } from '@/lib/i18n/routing';

export async function InstagramFeed({ settings }: { settings?: Record<string, unknown> }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.instagram');
  const site = await getSiteSettings();
  const posts = await getInstagramPosts(blockLimit(settings, 9) ?? 9);

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <h2 className="font-serif text-2xl text-ink sm:text-3xl">{headingOverride(settings, locale) ?? t('title')}</h2>
          {site.social.instagram && (
            <a
              href={site.social.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm font-medium text-clay hover:underline"
            >
              <Instagram size={16} /> {t('cta')}
            </a>
          )}
        </div>
        <div className="flex snap-x gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {posts.map((post) => (
            <a
              key={post.id}
              href={post.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square w-28 flex-shrink-0 snap-start overflow-hidden rounded-full border-2 border-sand-300 sm:w-32"
            >
              <StoreImage
                path={post.image}
                alt="Instagram post"
                fill
                sizes="128px"
                className="object-cover transition-transform duration-500 group-hover:scale-110"
              />
              <span className="absolute inset-0 grid place-items-center bg-ink/0 text-white opacity-0 transition group-hover:bg-ink/30 group-hover:opacity-100">
                <Instagram size={22} />
              </span>
            </a>
          ))}
        </div>
      </Container>
    </section>
  );
}
