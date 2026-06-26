import type { Metadata } from 'next';
import { Heebo } from 'next/font/google';
import { Toaster } from 'sonner';
import '../[locale]/globals.css';

/**
 * Root layout for the /admin surface — a SEPARATE root layout from the
 * storefront ([locale]/layout.tsx). The admin is a distinct, non-localized
 * application: its own <html> (English LTR — admin is English-only per
 * CLAUDE.md §3), no storefront chrome, noindex. Reuses the shared design
 * tokens (globals.css) for visual consistency.
 */

const heebo = Heebo({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-heebo',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Admin | LIVANO HOME',
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={heebo.variable}>
      <body className="min-h-screen bg-sand-100 font-sans text-ink antialiased">
        {children}
        <Toaster
          position="top-center"
          richColors
          dir="ltr"
          toastOptions={{ style: { fontFamily: 'var(--font-heebo)' } }}
        />
      </body>
    </html>
  );
}
