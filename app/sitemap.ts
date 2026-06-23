import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const languages = { he: base, en: `${base}/en` };

  // Phase 1: homepage in both locales with hreflang alternates.
  return [
    { url: base, lastModified: new Date(), changeFrequency: 'weekly', priority: 1, alternates: { languages } },
    { url: `${base}/en`, lastModified: new Date(), changeFrequency: 'weekly', priority: 1, alternates: { languages } },
  ];
}
