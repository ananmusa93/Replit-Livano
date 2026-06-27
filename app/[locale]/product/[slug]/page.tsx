import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Home, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';
import { Link } from '@/lib/i18n/navigation';
import { getProductDetail } from '@/lib/server/product';
import { pick, salePrice, formatPrice, discountBadge } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { ProductGallery } from '@/components/product/product-gallery';
import { ProductConfigurator } from '@/components/product/product-configurator';
import { ShareButton } from '@/components/product/share-button';
import { DeliveryBanner } from '@/components/product/delivery-banner';
import { RealHomes } from '@/components/product/real-homes';
import { ProductReviews } from '@/components/product/product-reviews';
import { ProductTabs } from '@/components/product/product-tabs';

// Revalidate daily so the computed delivery window stays fresh even if this
// route is ever statically prerendered (e.g. if generateStaticParams is added).
export const revalidate = 86400;

interface Props {
  params: { locale: Locale; slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductDetail(params.slug);
  if (!product) return { title: 'Product' };
  const name = pick(product.name, params.locale);
  const price = salePrice(product);
  return {
    title: `${name} | Livano Home`,
    description: pick(product.description, params.locale).slice(0, 160),
    alternates: {
      canonical: params.locale === 'he' ? `/product/${params.slug}` : `/en/product/${params.slug}`,
      languages: { he: `/product/${params.slug}`, en: `/en/product/${params.slug}` },
    },
    openGraph: {
      title: name,
      description: pick(product.description, params.locale).slice(0, 160),
      images: product.gallery.slice(0, 1).map(imageUrl),
      type: 'website',
    },
    other: {
      'product:price:amount': String(price),
      'product:price:currency': 'ILS',
    },
  };
}

export default async function ProductPage({ params }: Props) {
  setRequestLocale(params.locale);

  const product = await getProductDetail(params.slug);
  if (!product) notFound();

  const locale = params.locale;
  const isRtl = locale === 'he';
  const name = pick(product.name, locale);
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  const sale = salePrice(product);
  const onSale = sale < product.basePrice;
  const save = product.basePrice - sale;
  // Co-gate the gallery badge with the actual price reduction so a rounds-to-zero
  // discount can't show a badge over an unchanged price.
  const saleBadge = onSale ? discountBadge(product, locale) : null;
  // Single source of truth: derive aggregate from the reviews list when present.
  const reviewsCount = product.reviews?.length ?? product.reviewCount;
  const avgRating = product.reviews?.length
    ? product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
    : product.rating;
  const starsFull = Math.round(avgRating);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    image: product.gallery.map(imageUrl),
    sku: product.sku,
    description: pick(product.description, locale),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'ILS',
      price: sale,
      availability: 'https://schema.org/InStock',
    },
    aggregateRating:
      reviewsCount > 0
        ? { '@type': 'AggregateRating', ratingValue: Math.round(avgRating * 10) / 10, reviewCount: reviewsCount }
        : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="min-h-screen bg-sand-50 pb-16">
        {/* Breadcrumb */}
        <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 text-sm text-ink-muted">
            <Link href="/" className="flex items-center gap-1 transition-colors hover:text-clay">
              <Home className="h-3.5 w-3.5" />
              {isRtl ? 'בית' : 'Home'}
            </Link>
            <Chevron className="h-3.5 w-3.5 text-sand-400" />
            <Link href="/shop" className="transition-colors hover:text-clay">
              {isRtl ? 'חנות' : 'Shop'}
            </Link>
            <Chevron className="h-3.5 w-3.5 text-sand-400" />
            <span className="font-medium text-ink">{name}</span>
          </nav>
        </div>

        {/* Title / price / reviews */}
        <div className="mx-auto mt-5 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-start justify-between gap-3">
            <h1 className="min-w-0 text-2xl font-bold leading-tight text-ink sm:text-3xl lg:text-4xl" style={{ fontFamily: 'var(--font-frank)' }}>
              {name}
            </h1>
            <div className="pt-1">
              <ShareButton title={name} locale={locale} />
            </div>
          </div>

          {reviewsCount > 0 && (
            <a
              href="#reviews-section"
              className="mt-2 -mx-1 flex w-fit items-center gap-2 rounded-md px-1 py-0.5 transition-colors hover:bg-clay/5"
              aria-label={isRtl ? 'מעבר לביקורות' : 'Jump to reviews'}
            >
              <div className="flex shrink-0 gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < starsFull ? 'fill-clay text-clay' : 'fill-sand-300 text-sand-300'}`} />
                ))}
              </div>
              <span className="text-sm text-ink-muted">
                ({reviewsCount} {isRtl ? 'ביקורות' : 'Reviews'})
              </span>
            </a>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="text-2xl font-bold text-clay sm:text-3xl">{formatPrice(sale, locale)}</span>
            {onSale && (
              <span className="text-base text-ink-muted line-through sm:text-lg">{formatPrice(product.basePrice, locale)}</span>
            )}
            {save > 0 && (
              <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 sm:px-3 sm:text-sm">
                {isRtl ? `חיסכון ${formatPrice(save, locale)}` : `You save ${formatPrice(save, locale)}`}
              </span>
            )}
          </div>
        </div>

        {/* Gallery (+ social proof) + configurator */}
        <div className="mx-auto mt-6 grid max-w-7xl gap-5 px-4 sm:mt-8 sm:gap-8 sm:px-6 lg:grid-cols-2 lg:px-8">
          {/* Left: gallery, delivery, real homes, reviews */}
          <div className="space-y-6">
            <ProductGallery images={product.gallery} saleBadge={saleBadge} name={name} locale={locale} />
            <DeliveryBanner productionDays={product.productionDays} locale={locale} />
            {!!product.realHomes?.length && <RealHomes images={product.realHomes} locale={locale} />}
            {!!product.reviews?.length && (
              <ProductReviews reviews={product.reviews} locale={locale} />
            )}
          </div>

          {/* Right: configurator */}
          <ProductConfigurator product={product} locale={locale} />
        </div>

        {/* Tabs (full width) */}
        {!!product.tabs?.length && <ProductTabs tabs={product.tabs} locale={locale} />}
      </div>
    </>
  );
}
