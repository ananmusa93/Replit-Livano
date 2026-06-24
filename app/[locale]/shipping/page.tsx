import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { getLegalPage } from '@/lib/server/pages';
import { pick } from '@/lib/utils';
import { LegalPage } from '@/components/pages/legal-page';

const SLUG = 'shipping';
interface Props {
  params: { locale: Locale };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getLegalPage(SLUG);
  if (!data) return {};
  return {
    title: pick(data.seo.title, params.locale),
    description: pick(data.seo.description, params.locale),
    alternates: { canonical: `/${SLUG}`, languages: { he: `/${SLUG}`, en: `/en/${SLUG}` } },
  };
}

export default async function Page({ params }: Props) {
  setRequestLocale(params.locale);
  const data = await getLegalPage(SLUG);
  if (!data) notFound();
  return <LegalPage data={data} locale={params.locale} />;
}
