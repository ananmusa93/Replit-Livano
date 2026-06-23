import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { Locale } from '@/lib/i18n/routing';
import { getProductDetail, getRelatedProducts } from '@/lib/server/product';
import { pick, salePrice, formatPrice } from '@/lib/utils';
import { ProductGallery } from '@/components/product/product-gallery';
import { ProductPurchasePanel } from '@/components/product/product-purchase-panel';
import { ProductTabs } from '@/components/product/product-tabs';
import { ProductFaq } from '@/components/product/product-faq';
import { ProductCard } from '@/components/catalog/product-card';
import { Link } from '@/lib/i18n/navigation';
import { Home, ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  params: { locale: Locale; slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductDetail(params.slug);
  if (!product) return { title: 'Product' };
  const name = pick(product.name, params.locale);
  const price = salePrice(product.basePrice, product.discountPct);
  return {
    title: `${name} | Livano Home`,
    description: pick(product.description, params.locale).slice(0, 160),
    alternates: { canonical: `/product/${params.slug}` },
    openGraph: {
      title: name,
      description: pick(product.description, params.locale).slice(0, 160),
      images: product.gallery.slice(0, 1),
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

  const related = await getRelatedProducts(params.slug);
  const name = pick(product.name, params.locale);
  const isRtl = params.locale === 'he';
  const Chevron = isRtl ? ChevronLeft : ChevronRight;

  // JSON-LD structured data (Product schema)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    image: product.gallery,
    sku: product.sku,
    description: pick(product.description, params.locale),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'ILS',
      price: salePrice(product.basePrice, product.discountPct),
      availability: 'https://schema.org/InStock',
    },
    aggregateRating:
      product.reviewCount > 0
        ? { '@type': 'AggregateRating', ratingValue: product.rating, reviewCount: product.reviewCount }
        : undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="mx-auto max-w-screen-xl px-4 py-6">
        {/* Breadcrumb */}
        <nav className="mb-6 flex items-center gap-1 text-sm text-ink-muted">
          <Link href="/" className="flex items-center gap-1 hover:text-clay transition-colors">
            <Home size={13} />
            {isRtl ? 'בית' : 'Home'}
          </Link>
          <Chevron size={14} className="text-sand-400" />
          <Link href="/shop" className="hover:text-clay transition-colors">{isRtl ? 'חנות' : 'Shop'}</Link>
          <Chevron size={14} className="text-sand-400" />
          <span className="text-ink font-medium">{name}</span>
        </nav>

        {/* Gallery + purchase panel */}
        <div className="grid gap-8 lg:grid-cols-2">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ProductGallery images={product.gallery} alt={name} locale={params.locale} />
          </div>
          <ProductPurchasePanel product={product} locale={params.locale} />
        </div>

        {/* Tabs */}
        <div className="mt-14">
          <ProductTabs tabs={product.tabs} locale={params.locale} />
        </div>

        {/* FAQ */}
        {product.faq && product.faq.length > 0 && (
          <div className="mt-14">
            <ProductFaq items={product.faq} locale={params.locale} />
          </div>
        )}

        {/* Related products */}
        {related.length > 0 && (
          <div className="mt-14 mb-10">
            <h2 className="mb-6 text-xl font-bold text-ink" style={{ fontFamily: 'var(--font-frank)' }}>
              {isRtl ? 'מוצרים דומים' : 'You may also like'}
            </h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {related.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  locale={params.locale}
                  labels={{ addToCart: isRtl ? 'הוסף לסל' : 'Add to cart', off: isRtl ? 'הנחה' : 'off' }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
