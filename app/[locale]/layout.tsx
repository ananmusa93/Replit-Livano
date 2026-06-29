import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { Heebo, Frank_Ruhl_Libre } from 'next/font/google';
import { routing, localeDir, type Locale } from '@/lib/i18n/routing';
import { Toaster } from 'sonner';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { DraftBanner } from '@/components/pages/draft-banner';
import { WhatsAppFab } from '@/components/layout/whatsapp-fab';
import { ShoppingProvider } from '@/components/shopping/shopping-provider';
import { SettingsProvider } from '@/components/providers/settings-provider';
import { getSiteSettings } from '@/lib/server/settings';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import './globals.css';

const heebo = Heebo({
  subsets: ['latin', 'hebrew'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heebo',
  display: 'swap',
});

const frank = Frank_Ruhl_Libre({
  subsets: ['latin', 'hebrew'],
  weight: ['500', '600', '700'],
  variable: '--font-frank',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params: { locale } }: { params: { locale: string } }): Promise<Metadata> {
  const isHe = locale === 'he';
  const loc = isHe ? 'he' : 'en';
  const { seo } = await getSiteSettings();
  const title = pick(seo.metaTitle, loc);
  const description = pick(seo.metaDescription, loc);

  const meta: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: { default: title, template: `%s | ${seo.titleSuffix}` },
    description,
    openGraph: {
      type: 'website',
      siteName: seo.titleSuffix,
      locale: isHe ? 'he_IL' : 'en_US',
      title,
      description,
      ...(seo.ogImage ? { images: [{ url: imageUrl(seo.ogImage) }] } : {}),
    },
  };
  if (seo.googleSiteVerification) meta.verification = { google: seo.googleSiteVerification };
  return meta;
}

export default async function LocaleLayout({
  children,
  params: { locale },
}: {
  children: React.ReactNode;
  params: { locale: string };
}) {
  if (!routing.locales.includes(locale as Locale)) {
    notFound();
  }
  setRequestLocale(locale);
  const messages = await getMessages();
  const dir = localeDir[locale as Locale];
  const settings = await getSiteSettings();

  return (
    <html lang={locale} dir={dir} className={`${heebo.variable} ${frank.variable}`}>
      <body className="min-h-screen bg-sand font-sans text-ink antialiased">
        <NextIntlClientProvider messages={messages}>
          <SettingsProvider value={settings}>
          <ShoppingProvider>
            <DraftBanner />
            <Header />
            <main>{children}</main>
            <Footer />
            <WhatsAppFab />
            <Toaster position="top-center" richColors dir={dir} toastOptions={{ style: { fontFamily: 'var(--font-heebo)' } }} />
          </ShoppingProvider>
          </SettingsProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
