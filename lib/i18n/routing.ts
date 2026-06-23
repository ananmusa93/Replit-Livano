import { defineRouting } from 'next-intl/routing';

export const locales = ['he', 'en'] as const;
export type Locale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: 'he',
  // Hebrew (primary market) at "/", English at "/en".
  localePrefix: 'as-needed',
});

export const localeDir: Record<Locale, 'rtl' | 'ltr'> = {
  he: 'rtl',
  en: 'ltr',
};

export const localeLabel: Record<Locale, string> = {
  he: 'עברית',
  en: 'English',
};
