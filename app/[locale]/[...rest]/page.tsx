import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Link } from '@/lib/i18n/navigation';
import { Container } from '@/components/ui/container';
import { buttonClasses } from '@/components/ui/button';

// Phase 1 placeholder for all not-yet-built routes (shop, product, blog, etc.).
// Keeps navigation working without 404s; excluded from search indexing.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function ComingSoon({
  params: { locale },
}: {
  params: { locale: string; rest: string[] };
}) {
  setRequestLocale(locale);
  const isHe = locale === 'he';

  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center gap-4 py-24 text-center">
      <span className="text-xs font-medium uppercase tracking-widest text-clay">
        {isHe ? 'בקרוב' : 'Coming soon'}
      </span>
      <h1 className="font-serif text-3xl text-ink md:text-4xl">
        {isHe ? 'הדף הזה בבנייה' : 'This page is under construction'}
      </h1>
      <p className="max-w-md text-ink-muted">
        {isHe
          ? 'אנחנו עובדים על זה. בינתיים אפשר לחזור לדף הבית.'
          : "We're working on it. In the meantime, head back to the homepage."}
      </p>
      <Link href="/" className={buttonClasses({ variant: 'primary' })}>
        {isHe ? 'חזרה לדף הבית' : 'Back to home'}
      </Link>
    </Container>
  );
}
