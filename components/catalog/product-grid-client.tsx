'use client';

import { useState } from 'react';
import { Heart, Eye } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Rating } from '@/components/ui/rating';
import { QuickViewModal } from './quick-view-modal';
import { StoreImage } from '@/components/ui/store-image';
import { cn, discountBadge, formatPrice, pick, salePrice } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';
import type { Product } from '@/lib/supabase/types';

interface Props {
  products: Product[];
  locale: Locale;
  view: 'grid' | 'list';
  t: {
    addToCart: string;
    quickView: string;
    viewProduct: string;
    wishlist: string;
    close: string;
    noProducts: string;
    clearFilters: string;
    viewAll: string;
    sale: string;
    best: string;
    newLabel: string;
  };
  onClearFilters?: () => void;
}

function ProductCardGrid({
  product,
  locale,
  onQuickView,
  t,
}: {
  product: Product;
  locale: Locale;
  onQuickView: (p: Product) => void;
  t: Props['t'];
}) {
  const name = pick(product.name, locale);
  const final = salePrice(product);
  const onSale = final < product.basePrice;

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-sand-200 bg-white transition-shadow hover:shadow-lg">
      <div className="relative aspect-square overflow-hidden bg-sand-100">
        <Link href={`/product/${product.slug}`} aria-label={name} className="relative block h-full w-full">
          <StoreImage
            path={product.image}
            alt={name}
            fill
            context="gridCard"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Badges */}
        <div className="absolute end-3 top-3 flex flex-col gap-1">
          {onSale && (
            <span className="rounded-full bg-clay px-2.5 py-1 text-xs font-semibold text-white">
              {discountBadge(product, locale)}
            </span>
          )}
          {product.isBestSeller && (
            <span className="rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
              {t.best}
            </span>
          )}
        </div>

        {/* Wishlist */}
        <button
          type="button"
          aria-label={t.wishlist}
          className="absolute start-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-sm transition-colors hover:text-clay"
        >
          <Heart size={16} />
        </button>

        {/* Quick View overlay */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full transition-transform duration-300 group-hover:translate-y-0">
          <button
            onClick={() => onQuickView(product)}
            className="flex w-full items-center justify-center gap-2 bg-ink/90 py-3 text-sm font-medium text-white hover:bg-ink transition-colors"
          >
            <Eye size={15} />
            {t.quickView}
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 text-center">
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-1 font-medium text-ink hover:text-clay transition-colors"
        >
          {name}
        </Link>
        <Rating value={product.rating} count={product.reviewCount} className="justify-center" />
        <div className="mt-1 flex items-center justify-center gap-2">
          <span className={cn('font-semibold', onSale ? 'text-clay' : 'text-ink')}>
            {formatPrice(final, locale)}
          </span>
          {onSale && (
            <span className="text-sm text-ink-muted line-through">
              {formatPrice(product.basePrice, locale)}
            </span>
          )}
        </div>
        <button className="mt-auto w-full rounded-full bg-clay px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-clay-dark">
          {t.addToCart}
        </button>
      </div>
    </div>
  );
}

function ProductCardList({
  product,
  locale,
  onQuickView,
  t,
}: {
  product: Product;
  locale: Locale;
  onQuickView: (p: Product) => void;
  t: Props['t'];
}) {
  const name = pick(product.name, locale);
  const final = salePrice(product);
  const onSale = final < product.basePrice;

  return (
    <div className="group flex gap-4 rounded-2xl border border-sand-200 bg-white p-4 transition-shadow hover:shadow-md">
      <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-sand-100">
        <StoreImage
          path={product.image}
          alt={name}
          fill
          context="thumb"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 justify-center">
        <Link
          href={`/product/${product.slug}`}
          className="font-semibold text-ink hover:text-clay transition-colors"
        >
          {name}
        </Link>
        <Rating value={product.rating} count={product.reviewCount} />
        <div className="flex items-center gap-2 mt-1">
          <span className={cn('font-bold text-lg', onSale ? 'text-clay' : 'text-ink')}>
            {formatPrice(final, locale)}
          </span>
          {onSale && (
            <span className="text-sm text-ink-muted line-through">
              {formatPrice(product.basePrice, locale)}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-2 justify-center shrink-0">
        <button
          onClick={() => onQuickView(product)}
          className="flex items-center gap-1.5 rounded-full border border-sand-300 px-3 py-2 text-xs text-ink hover:border-clay hover:text-clay transition-colors"
        >
          <Eye size={13} />
          {t.quickView}
        </button>
        <button className="rounded-full bg-clay px-3 py-2 text-xs font-medium text-white hover:bg-clay-dark transition-colors">
          {t.addToCart}
        </button>
      </div>
    </div>
  );
}

export function ProductGridClient({ products, locale, view, t, onClearFilters }: Props) {
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p className="text-2xl mb-2">🛋️</p>
        <p className="text-ink font-medium mb-1">{t.noProducts}</p>
        {onClearFilters && (
          <button onClick={onClearFilters} className="mt-4 text-sm text-clay hover:underline">
            {t.clearFilters}
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      {view === 'list' ? (
        <div className="flex flex-col gap-3">
          {products.map((p) => (
            <ProductCardList key={p.id} product={p} locale={locale} onQuickView={setQuickViewProduct} t={t} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCardGrid key={p.id} product={p} locale={locale} onQuickView={setQuickViewProduct} t={t} />
          ))}
        </div>
      )}

      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          locale={locale}
          onClose={() => setQuickViewProduct(null)}
          t={{ viewProduct: t.viewProduct, addToCart: t.addToCart, wishlist: t.wishlist, close: t.close }}
        />
      )}
    </>
  );
}
