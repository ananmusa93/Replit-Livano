import Image from 'next/image';
import { Link } from '@/lib/i18n/navigation';
import { imageUrl } from '@/lib/storage';
import { pick, type LocalizedText } from '@/lib/utils';
import type { Locale } from '@/lib/i18n/routing';
import type { Category } from '@/lib/supabase/types';

export function CategoryCard({
  category,
  locale,
  productsLabel,
}: {
  category: Category;
  locale: Locale;
  productsLabel: string;
}) {
  const name = pick(category.name as LocalizedText, locale);

  return (
    <Link
      href={`/category/${category.slug}`}
      className="group flex flex-col items-center gap-3 text-center"
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-full border border-sand-300 bg-sand-100 shadow-sm transition-transform duration-300 group-hover:-translate-y-1 group-hover:shadow-md">
        <Image
          src={imageUrl(category.image)}
          alt={name}
          fill
          sizes="(max-width: 640px) 40vw, (max-width: 1024px) 20vw, 15vw"
          className="object-cover transition-transform duration-500 group-hover:scale-110"
        />
        {/* Desktop: product count revealed on hover */}
        <div className="absolute inset-0 hidden items-center justify-center bg-ink/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:flex">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-medium text-ink">
            {category.productCount} {productsLabel}
          </span>
        </div>
      </div>
      <div className="space-y-0.5">
        <span className="block text-sm font-medium text-ink">{name}</span>
        {/* Mobile: product count always visible */}
        <span className="block text-xs text-ink-muted sm:hidden">
          {category.productCount} {productsLabel}
        </span>
      </div>
    </Link>
  );
}
