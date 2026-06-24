import type { Metadata } from 'next';
import Image from 'next/image';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { Link } from '@/lib/i18n/navigation';
import { getProductsCatalog } from '@/lib/server/catalog';
import { getCategories, getCollections } from '@/lib/server/home';
import { pageMetadata } from '@/lib/server/pages';
import { pick } from '@/lib/utils';
import { imageUrl } from '@/lib/storage';
import { CategoryHero } from '@/components/catalog/category-hero';
import { CategoryCard } from '@/components/catalog/category-card';
import { CatalogToolbar } from '@/components/catalog/catalog-toolbar';
import { FilterSidebar } from '@/components/catalog/filter-sidebar';
import { FilterDrawer } from '@/components/catalog/filter-drawer';
import { ProductGridClient } from '@/components/catalog/product-grid-client';
import { CatalogPagination } from '@/components/catalog/catalog-pagination';

const LIMIT = 20;

interface Props {
  params: { locale: Locale };
  searchParams: { q?: string; sort?: string; view?: string; promo?: string; minPrice?: string; maxPrice?: string; page?: string };
}

export async function generateMetadata({ params }: { params: { locale: Locale } }): Promise<Metadata> {
  return pageMetadata(
    {
      title: { he: 'החנות', en: 'Shop' },
      description: {
        he: 'כל הקולקציה של ליבאנו הום — ספות, מיטות, שולחנות ועוד, בהתאמה אישית.',
        en: 'The full Livano Home collection — sofas, beds, tables and more, made to order.',
      },
    },
    params.locale,
    'shop',
  );
}

export default async function ShopPage({ params, searchParams }: Props) {
  setRequestLocale(params.locale);

  const sort = (searchParams.sort as any) || 'featured';
  const q = searchParams.q || '';
  const view = searchParams.view || 'grid';
  const promo = (searchParams.promo as any) || '';
  const minPrice = Number(searchParams.minPrice || 0);
  const maxPrice = Number(searchParams.maxPrice || 99999);
  const page = Math.max(1, Number(searchParams.page || 1));
  const isRtl = params.locale === 'he';

  const { products, total } = await getProductsCatalog(null, {
    sort, q, promo, minPrice, maxPrice, page, limit: LIMIT,
  });
  const [categories, collections] = await Promise.all([getCategories(), getCollections()]);

  const tShared = {
    showing: isRtl ? 'מציג' : 'Showing',
    products: isRtl ? 'מוצרים' : 'products',
    searchPlaceholder: isRtl ? 'חיפוש...' : 'Search...',
    sort: isRtl ? 'מיון' : 'Sort',
    sortOptions: isRtl
      ? { featured: 'מומלצים', price_asc: 'מחיר: נמוך לגבוה', price_desc: 'מחיר: גבוה לנמוך', best_selling: 'הנמכרים ביותר', newest: 'חדש ביותר' }
      : { featured: 'Featured', price_asc: 'Price: Low to High', price_desc: 'Price: High to Low', best_selling: 'Best Selling', newest: 'Newest' },
  };

  const tFilter = {
    filters: isRtl ? 'סינון' : 'Filters',
    clearAll: isRtl ? 'נקה הכל' : 'Clear all',
    price: isRtl ? 'מחיר' : 'Price',
    min: isRtl ? 'מינ׳' : 'Min',
    max: isRtl ? 'מקס׳' : 'Max',
    style: isRtl ? 'סגנון' : 'Style',
    promotions: isRtl ? 'מבצעים' : 'Promotions',
    sale: isRtl ? 'מבצע' : 'Sale',
    bestSeller: isRtl ? 'נמכר ביותר' : 'Best Seller',
    newArrival: isRtl ? 'חדש' : 'New Arrival',
    openFilters: isRtl ? 'סינון' : 'Filters',
  };

  const tGrid = {
    addToCart: isRtl ? 'הוסף לסל' : 'Add to cart',
    quickView: isRtl ? 'תצוגה מהירה' : 'Quick view',
    viewProduct: isRtl ? 'צפה במוצר' : 'View product',
    wishlist: isRtl ? 'מועדפים' : 'Wishlist',
    close: isRtl ? 'סגור' : 'Close',
    noProducts: isRtl ? 'לא נמצאו מוצרים' : 'No products found',
    clearFilters: isRtl ? 'נקה סינון' : 'Clear filters',
    viewAll: isRtl ? 'צפה בהכל' : 'View all',
    sale: isRtl ? 'מבצע' : 'Sale',
    best: isRtl ? 'מומלץ' : 'Best',
    newLabel: isRtl ? 'חדש' : 'New',
  };

  const tHero = {
    home: isRtl ? 'בית' : 'Home',
    shop: isRtl ? 'חנות' : 'Shop',
  };

  return (
    <>
      <CategoryHero category={null} locale={params.locale} t={tHero} />

      {/* Shop by Category */}
      <section className="border-b border-sand-200 py-12">
        <div className="mx-auto max-w-screen-xl px-4">
          <h2 className="mb-6 font-serif text-2xl text-ink sm:text-3xl">
            {isRtl ? 'קנו לפי קטגוריה' : 'Shop by Category'}
          </h2>
          <div className="grid grid-cols-3 gap-5 sm:grid-cols-4 lg:grid-cols-6">
            {categories.slice(0, 6).map((c) => (
              <CategoryCard
                key={c.id}
                category={c}
                locale={params.locale}
                productsLabel={isRtl ? 'מוצרים' : 'products'}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Featured Collections */}
      <section className="py-12">
        <div className="mx-auto max-w-screen-xl px-4">
          <h2 className="mb-6 font-serif text-2xl text-ink sm:text-3xl">
            {isRtl ? 'קולקציות נבחרות' : 'Featured Collections'}
          </h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {collections.map((col) => (
              <Link
                key={col.id}
                href="/shop"
                className="group relative block aspect-[3/2] overflow-hidden rounded-2xl border border-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <Image
                  src={imageUrl(col.image)}
                  alt={pick(col.title, params.locale)}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-ink/30 transition-colors duration-300 group-hover:bg-ink/45" />
                <div className="absolute inset-0 flex items-end p-5">
                  <h3 className="font-serif text-xl text-white">{pick(col.title, params.locale)}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-screen-xl px-4 py-8">
        <h2 className="mb-6 font-serif text-2xl text-ink sm:text-3xl">
          {isRtl ? 'כל המוצרים' : 'All Products'}
        </h2>

        <div className="flex items-center gap-3 mb-2 lg:hidden">
          <FilterDrawer promo={promo} minPrice={minPrice} maxPrice={maxPrice} isRtl={isRtl} t={tFilter} />
          <div className="flex-1">
            <CatalogToolbar total={total} sort={sort} q={q} view={view} t={tShared} />
          </div>
        </div>

        <div className="hidden lg:block">
          <CatalogToolbar total={total} sort={sort} q={q} view={view} t={tShared} />
        </div>

        <div className="mt-6 flex gap-8">
          <div className="hidden lg:block w-52 shrink-0 sticky top-24 self-start">
            <FilterSidebar promo={promo} minPrice={minPrice} maxPrice={maxPrice} isRtl={isRtl} t={tFilter} />
          </div>
          <div className="flex-1 min-w-0">
            <ProductGridClient
              products={products}
              locale={params.locale}
              view={view === 'list' ? 'list' : 'grid'}
              t={tGrid}
            />
            <CatalogPagination page={page} total={total} limit={LIMIT} isRtl={isRtl} />
          </div>
        </div>
      </div>
    </>
  );
}
