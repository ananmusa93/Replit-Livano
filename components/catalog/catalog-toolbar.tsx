'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Search, Grid3X3, LayoutList, X } from 'lucide-react';
import { useCallback, useTransition } from 'react';
import type { SortOption } from '@/lib/server/catalog';

interface Props {
  total: number;
  sort: SortOption;
  q: string;
  view: string;
  t: {
    showing: string;
    products: string;
    searchPlaceholder: string;
    sort: string;
    sortOptions: Record<string, string>;
  };
}

export function CatalogToolbar({ total, sort, q, view, t }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const update = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) params.set(key, value);
      else params.delete(key);
      if (key !== 'page') params.delete('page');
      startTransition(() => router.push(`${pathname}?${params.toString()}`));
    },
    [pathname, router, searchParams],
  );

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between py-4 border-b border-sand-200">
      {/* Count */}
      <p className="text-sm text-ink-muted shrink-0">
        {t.showing} <span className="font-semibold text-ink">{total}</span> {t.products}
      </p>

      <div className="flex items-center gap-2 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-[160px] max-w-xs">
          <Search size={15} className="absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none" />
          <input
            type="text"
            defaultValue={q}
            placeholder={t.searchPlaceholder}
            onChange={(e) => {
              const v = e.target.value;
              clearTimeout((window as any).__catalogSearch);
              (window as any).__catalogSearch = setTimeout(() => update('q', v), 350);
            }}
            className="w-full rounded-full border border-sand-300 bg-white ps-8 pe-8 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none"
          />
          {q && (
            <button
              onClick={() => update('q', '')}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Sort */}
        <select
          value={sort}
          onChange={(e) => update('sort', e.target.value)}
          className="rounded-full border border-sand-300 bg-white px-3 py-2 text-sm text-ink focus:border-clay focus:outline-none cursor-pointer"
        >
          {Object.entries(t.sortOptions).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>

        {/* View switcher */}
        <div className="flex items-center gap-1 rounded-full border border-sand-300 bg-white p-1">
          <button
            onClick={() => update('view', 'grid')}
            className={`grid h-7 w-7 place-items-center rounded-full transition-colors ${
              view !== 'list' ? 'bg-clay text-white' : 'text-ink-muted hover:text-ink'
            }`}
            aria-label="Grid view"
          >
            <Grid3X3 size={14} />
          </button>
          <button
            onClick={() => update('view', 'list')}
            className={`grid h-7 w-7 place-items-center rounded-full transition-colors ${
              view === 'list' ? 'bg-clay text-white' : 'text-ink-muted hover:text-ink'
            }`}
            aria-label="List view"
          >
            <LayoutList size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
