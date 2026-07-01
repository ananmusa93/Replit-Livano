import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./lib/i18n/request.ts');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // container-portable build (AWS/GCP/Azure/DO/VPS) per ARCHITECTURE.md §1
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  // Keep prefetched/visited dynamic routes warm in the client Router Cache. Next 14.2
  // defaults `dynamic` to 0s (every admin nav refetches cold → the "slow first click"
  // feel); 30s makes revisits instant. Mutations still revalidate, so staleness is bounded.
  experimental: { staleTimes: { dynamic: 30, static: 180 } },
  images: {
    // Modern formats, negotiated per-browser via the Accept header (AVIF first, then WebP).
    // next/image generates these on the fly at delivery from the single stored original —
    // no physical variants in Storage (see ARCHITECTURE.md §5 + Reference Doc/phase1.md).
    formats: ['image/avif', 'image/webp'],
    // Cache each optimized variant at the edge for 31 days → far fewer re-optimizations
    // (every transform is metered on Vercel). Cache is busted by a new path/filename on replace.
    minimumCacheTTL: 2678400, // 31 days
    // Responsive width ladder for full-width/responsive images (chosen via the `sizes` prop).
    // Trimmed from the 8 defaults: dropped 750 (≈828) and 3840 (4K — rare + most expensive to
    // generate); added 2560 for retina large desktops. Fewer widths = fewer billed transforms.
    deviceSizes: [640, 828, 1080, 1200, 1920, 2560],
    // Width ladder for explicitly-sized small images (thumbnails, swatches, avatars).
    imageSizes: [32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' }, // seed/testing placeholders
      { protocol: 'https', hostname: '*.supabase.co' },        // the `media` Storage bucket
    ],
  },
};

export default withNextIntl(nextConfig);
