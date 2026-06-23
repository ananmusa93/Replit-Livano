import { ChevronLeft, ChevronRight, Home } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { imageUrl } from '@/lib/storage';
import { pick } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';
import type { Category } from '@/lib/supabase/types';

interface Props {
  category: Category | null;
  locale: Locale;
  t: { home: string; shop: string };
}

export function CategoryHero({ category, locale, t }: Props) {
  const isRtl = locale === 'he';
  const ChevronStart = isRtl ? ChevronLeft : ChevronRight;
  const name = category ? pick(category.name, locale) : t.shop;

  return (
    <div className="relative h-52 md:h-72 overflow-hidden bg-sand-200">
      {category?.image && (
        <img
          src={imageUrl(category.image)}
          alt={name}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-ink/40" />

      <div className="relative flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-white">
        {/* Breadcrumb */}
        <nav
          aria-label="breadcrumb"
          className="flex items-center gap-1 text-sm text-white/80"
        >
          <Link href="/" className="hover:text-white transition-colors flex items-center gap-1">
            <Home size={13} />
            {t.home}
          </Link>
          <ChevronStart size={14} className="text-white/50" />
          <Link href="/shop" className="hover:text-white transition-colors">
            {t.shop}
          </Link>
          {category && (
            <>
              <ChevronStart size={14} className="text-white/50" />
              <span className="text-white font-medium">{name}</span>
            </>
          )}
        </nav>

        {/* Title */}
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-frank)' }}>
          {name}
        </h1>
        {category && (
          <p className="text-white/80 text-sm">
            {category.productCount > 0 ? `${category.productCount} מוצרים` : ''}
          </p>
        )}
      </div>
    </div>
  );
}
