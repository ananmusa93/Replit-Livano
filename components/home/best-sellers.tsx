import { getLocale, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { ProductCard } from '@/components/catalog/product-card';
import { getBestSellers, getProductsByIds } from '@/lib/server/home';
import { headingOverride, blockLimit, manualIds } from '@/lib/blocks/settings';
import type { Locale } from '@/lib/i18n/routing';

export async function BestSellers({ settings }: { settings?: Record<string, unknown> }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.bestSellers');
  const tp = await getTranslations('product');
  const ids = manualIds(settings);
  const products = ids ? await getProductsByIds(ids) : await getBestSellers(blockLimit(settings, 8));

  return (
    <section className="bg-sand-100 py-14 sm:py-20">
      <Container>
        <SectionHeading
          title={headingOverride(settings, locale) ?? t('title')}
          action={{ label: t('viewAll'), href: '/shop' }}
          align="start"
        />
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              locale={locale}
              labels={{ addToCart: tp('addToCart'), off: tp('off') }}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
