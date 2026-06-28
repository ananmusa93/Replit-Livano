import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { getLegalPage, pageMetadata } from '@/lib/server/pages';
import { LegalPage } from '@/components/pages/legal-page';

const SLUG = 'shipping';

// Reads draftMode() (admin Preview) → must render dynamically.
export const dynamic = 'force-dynamic';

interface Props {
  params: { locale: Locale };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await getLegalPage(SLUG);
  if (!data) return {};
  return pageMetadata(data.seo, params.locale, SLUG);
}

export default async function Page({ params }: Props) {
  setRequestLocale(params.locale);
  const data = await getLegalPage(SLUG);
  if (!data) notFound();
  return <LegalPage data={data} locale={params.locale} />;
}
