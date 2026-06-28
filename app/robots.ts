import type { MetadataRoute } from 'next';

/**
 * robots.txt. Crawlers may index the public storefront but NOT the admin, the API,
 * or transactional/account routes (no SEO value + shouldn't be indexed). Both
 * locale variants are disallowed (he at "/", en at "/en"). References the sitemap.
 */

// Account/transactional routes that must not be indexed (he + en variants).
const PRIVATE_PATHS = ['cart', 'checkout', 'order-confirmation', 'wishlist', 'account', 'search'];

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const disallow = [
    '/admin',
    '/api',
    ...PRIVATE_PATHS.map((p) => `/${p}`),
    ...PRIVATE_PATHS.map((p) => `/en/${p}`),
  ];
  return {
    rules: { userAgent: '*', allow: '/', disallow },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
