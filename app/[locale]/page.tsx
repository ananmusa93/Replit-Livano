import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { Hero, type HeroSlideView } from '@/components/home/hero';
import { AnnouncementMarquee } from '@/components/layout/announcement-marquee';
import { CommunityUgc } from '@/components/home/community-ugc';
import { InstagramFeed } from '@/components/home/instagram-feed';
import { CategoryGrid } from '@/components/home/category-grid';
import { BestSellers } from '@/components/home/best-sellers';
import { ShopByLook } from '@/components/home/shop-by-look';
import { CollectionShowcase } from '@/components/home/collection-showcase';
import { BrandStory } from '@/components/home/brand-story';
import { Testimonials } from '@/components/home/testimonials';
import { BlogPreview } from '@/components/home/blog-preview';
import { getHeroSlides, getAnnouncements } from '@/lib/server/home';
import { imageUrl } from '@/lib/storage';
import { pick } from '@/lib/utils';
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
  const lc = locale as Locale;

  const [slides, announcements] = await Promise.all([getHeroSlides(), getAnnouncements()]);

  const heroView: HeroSlideView[] = slides.map((s) => ({
    id: s.id,
    image: imageUrl(s.image),
    headline: pick(s.headline, lc),
    subhead: pick(s.subhead, lc),
    primary: { label: pick(s.ctaPrimary.label, lc), href: s.ctaPrimary.href },
    secondary: s.ctaSecondary
      ? { label: pick(s.ctaSecondary.label, lc), href: s.ctaSecondary.href }
      : undefined,
  }));

  const announcementItems = announcements.map((a) => pick(a.text, lc));

  return (
    <>
      <Hero slides={heroView} />
      <AnnouncementMarquee items={announcementItems} speedSeconds={30} />
      <CommunityUgc />
      <InstagramFeed />
      <CategoryGrid />
      <BestSellers />
      <ShopByLook />
      <CollectionShowcase />
      <BrandStory />
      <Testimonials />
      <BlogPreview />
    </>
  );
}
