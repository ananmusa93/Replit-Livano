import { getLocale, getTranslations } from 'next-intl/server';
import { Container } from '@/components/ui/container';
import { SectionHeading } from '@/components/ui/section-heading';
import { CategoryCard } from '@/components/catalog/category-card';
import { getCategories } from '@/lib/server/home';
import type { Locale } from '@/lib/i18n/routing';

export async function CategoryGrid() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations('home.categories');
  const categories = await getCategories();

  return (
    <section className="py-14 sm:py-20">
      <Container>
        <SectionHeading title={t('title')} />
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
