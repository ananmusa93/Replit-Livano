import type { Block } from '@/lib/blocks/types';
import type { Locale } from '@/lib/i18n/routing';
import { getHeroSlides, getAnnouncements } from '@/lib/server/home';
import { imageUrl } from '@/lib/storage';
import { pick } from '@/lib/utils';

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

/**
 * Storefront block renderer (Slice 7 — Phase A). Maps each block `type` → its fixed
 * design-system component and renders enabled blocks in array order. This is the
 * type→component dispatch (mirrors the Slice-6 content-editor switch, on the render
 * side); the same renderer will serve landing pages (kind='landing') unchanged.
 *
 * Phase A wraps the EXISTING section components 1:1 so output is identical to the old
 * hardcoded home page — only the order/visibility is now data-driven. The 9 catalog/
 * content sections self-fetch; Hero + Announcement get their data here (as page.tsx did).
 */

/** Render one block (async — some blocks fetch their own data). */
async function BlockView({ block, locale }: { block: Block; locale: Locale }) {
  switch (block.type) {
    case 'hero': {
      const slides = await getHeroSlides();
      const view: HeroSlideView[] = slides.map((s) => ({
        id: s.id,
        image: imageUrl(s.image),
        headline: pick(s.headline, locale),
        subhead: pick(s.subhead, locale),
        primary: { label: pick(s.ctaPrimary.label, locale), href: s.ctaPrimary.href },
        secondary: s.ctaSecondary
          ? { label: pick(s.ctaSecondary.label, locale), href: s.ctaSecondary.href }
          : undefined,
      }));
      return <Hero slides={view} settings={block.settings as { height?: string; overlay?: string }} />;
    }
    case 'announcement-bar': {
      const announcements = await getAnnouncements();
      return <AnnouncementMarquee items={announcements.map((a) => pick(a.text, locale))} speedSeconds={30} />;
    }
    case 'community-ugc':
      return <CommunityUgc settings={block.settings} />;
    case 'instagram-feed':
      return <InstagramFeed settings={block.settings} />;
    case 'category-grid':
      return <CategoryGrid settings={block.settings} />;
    case 'best-sellers':
      return <BestSellers settings={block.settings} />;
    case 'shop-by-look':
      return <ShopByLook />;
    case 'collection-showcase':
      return <CollectionShowcase settings={block.settings} />;
    case 'brand-story':
      return <BrandStory />;
    case 'testimonials':
      return <Testimonials settings={block.settings} />;
    case 'blog-preview':
      return <BlogPreview settings={block.settings} />;
    default:
      return null;
  }
}

/** Render an ordered list of blocks (enabled only). */
export function BlockRenderer({ blocks, locale }: { blocks: Block[]; locale: Locale }) {
  return (
    <>
      {blocks
        .filter((b) => b.enabled)
        .map((b) => {
          // Device visibility is honored centrally (no per-section change needed).
          const dv = (b.settings as Record<string, unknown> | undefined)?.deviceVisibility;
          const cls = dv === 'desktop' ? 'hidden md:block' : dv === 'mobile' ? 'md:hidden' : undefined;
          if (cls) {
            return (
              <div key={b.id} className={cls}>
                <BlockView block={b} locale={locale} />
              </div>
            );
          }
          return <BlockView key={b.id} block={b} locale={locale} />;
        })}
    </>
  );
}
