import { getLocale, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { CategoryCard } from '@/components/catalog/category-card';
import { getCategories, getCategoriesByIds } from '@/lib/server/home';
import { headingOverride, blockLimit, manualIds } from '@/lib/blocks/settings';
import type { Locale } from '@/lib/i18n/routing';

export async function CategoryGrid({ settings }: { settings?: Record<string, unknown> }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.categories');
  const ids = manualIds(settings);
  const categories = ids ? await getCategoriesByIds(ids) : await getCategories(blockLimit(settings));

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={headingOverride(settings, locale) ?? t('title')} />
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
          {categories.map((category) => (
            <CategoryCard
              key={category.id}
              category={category}
              locale={locale}
              productsLabel={t('products')}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
