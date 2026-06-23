import type { Metadata } from 'next';
import { setRequestLocale } from 'next-intl/server';
import type { Locale } from '@/lib/i18n/routing';
import { getProductsCatalog } from '@/lib/server/catalog';
import { CategoryHero } from '@/components/catalog/category-hero';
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

export const metadata: Metadata = {
  title: 'החנות | Livano Home',
  alternates: { languages: { he: '/shop', en: '/en/shop' } },
};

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

      <div className="mx-auto max-w-screen-xl px-4 py-8">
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
