import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { getLandingPage } from '@/lib/server/landing';
import { BlockRenderer } from '@/components/blocks/block-renderer';
import { pick, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';

// Landing pages are user-created (unbounded slugs) + draft-previewable → always dynamic.
export const dynamic = 'force-dynamic';

interface Props {
  params: { locale: Locale; slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = await getLandingPage(params.slug);
  if (!page) return {};
  const seo = page.seo as Record<string, any>;
  const metaTitle = seo.metaTitle as LocalizedText | undefined;
  const title = (metaTitle && pick(metaTitle, params.locale)) || pick(page.title, params.locale);
  return {
    title,
    robots: page.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function LandingRoute({ params }: Props) {
  setRequestLocale(params.locale);
  const page = await getLandingPage(params.slug);
  if (!page) notFound();
  return <BlockRenderer blocks={page.blocks} locale={params.locale} />;
}
