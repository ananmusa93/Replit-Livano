import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { getHomeBlocks } from '@/lib/server/home';
import { BlockRenderer } from '@/components/blocks/block-renderer';
import type { Locale } from '@/lib/i18n/routing';

export function generateMetadata({ params: { locale } }: { params: { locale: string } }): Metadata {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  return {
    alternates: {
      canonical: locale === 'he' ? '/' : '/en',
      languages: { he: base, en: `${base}/en`, 'x-default': base },
    },
  };
}

export default async function HomePage({ params: { locale } }: { params: { locale: string } }) {
  setRequestLocale(locale);
  // The home page is now composed from the block registry (pages row kind='home',
  // content.blocks) instead of hardcoded JSX. With no saved layout it falls back to
  // the default composition, so the output is identical to before.
  const blocks = await getHomeBlocks();
  return <BlockRenderer blocks={blocks} locale={locale as Locale} />;
}
