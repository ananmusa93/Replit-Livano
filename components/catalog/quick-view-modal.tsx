'use client';

import { useEffect } from 'react';
import { X, ExternalLink, Heart } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { Rating } from '@/components/ui/rating';
import { StoreImage } from '@/components/ui/store-image';
import { discountBadge, formatPrice, pick, salePrice } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';
import type { Product } from '@/lib/supabase/types';

interface Props {
  product: Product;
  locale: Locale;
  onClose: () => void;
  t: { viewProduct: string; addToCart: string; wishlist: string; close: string };
}

export function QuickViewModal({ product, locale, onClose, t }: Props) {
  const name = pick(product.name, locale);
  const final = salePrice(product);
  const onSale = final < product.basePrice;
  const badge = discountBadge(product, locale);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', esc);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={name}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-2xl rounded-2xl bg-white shadow-2xl overflow-hidden animate-fade-up">
        <button
          onClick={onClose}
          className="absolute end-4 top-4 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink shadow-sm hover:text-clay transition-colors"
          aria-label={t.close}
        >
          <X size={16} />
        </button>

        <div className="flex flex-col sm:flex-row">
          {/* Image */}
          <div className="relative aspect-square w-full sm:w-64 shrink-0 bg-sand-100">
            <StoreImage
              path={product.image}
              alt={name}
              fill
              context="card"
              className="object-cover"
            />
            {onSale && badge && (
              <span className="absolute end-3 top-3 rounded-full bg-clay px-2.5 py-1 text-xs font-semibold text-white">
                {badge}
              </span>
            )}
          </div>

          {/* Info */}
          <div className="flex flex-1 flex-col gap-4 p-6">
            <div>
              <h2 className="text-xl font-bold text-ink leading-tight">{name}</h2>
              <div className="mt-1">
                <Rating value={product.rating} count={product.reviewCount} />
              </div>
            </div>

            <div className="flex items-baseline gap-2">
              <span className={`text-2xl font-bold ${onSale ? 'text-clay' : 'text-ink'}`}>
                {formatPrice(final, locale)}
              </span>
              {onSale && (
                <span className="text-sm text-ink-muted line-through">
                  {formatPrice(product.basePrice, locale)}
                </span>
              )}
            </div>

            <div className="mt-auto flex flex-col gap-2 pt-4 border-t border-sand-200">
              <Link
                href={`/product/${product.slug}`}
                className="flex items-center justify-center gap-2 w-full rounded-full bg-clay px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-clay-dark"
              >
                {t.viewProduct}
                <ExternalLink size={14} />
              </Link>
              <button className="flex items-center justify-center gap-2 w-full rounded-full border border-sand-300 px-4 py-3 text-sm font-medium text-ink transition-colors hover:border-clay hover:text-clay">
                <Heart size={14} />
                {t.wishlist}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
