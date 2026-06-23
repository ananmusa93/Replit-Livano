'use client';

import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  page: number;
  total: number;
  limit: number;
  isRtl: boolean;
}

export function CatalogPagination({ page, total, limit, isRtl }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const totalPages = Math.ceil(total / limit);

  if (totalPages <= 1) return null;

  const go = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(p));
    router.push(`${pathname}?${params.toString()}`);
  };

  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7) return i + 1;
    if (page <= 4) return i + 1;
    if (page >= totalPages - 3) return totalPages - 6 + i;
    return page - 3 + i;
  });

  const Prev = isRtl ? ChevronRight : ChevronLeft;
  const Next = isRtl ? ChevronLeft : ChevronRight;

  return (
    <nav className="flex items-center justify-center gap-1 pt-8" aria-label="Pagination">
      <button
        onClick={() => go(page - 1)}
        disabled={page === 1}
        className="grid h-9 w-9 place-items-center rounded-full border border-sand-300 text-ink disabled:opacity-40 hover:border-clay hover:text-clay transition-colors"
      >
        <Prev size={16} />
      </button>

      {pages[0] > 1 && (
        <>
          <button onClick={() => go(1)} className="grid h-9 w-9 place-items-center rounded-full border border-sand-300 text-sm text-ink hover:border-clay hover:text-clay transition-colors">
            1
          </button>
          {pages[0] > 2 && <span className="px-1 text-ink-muted">…</span>}
        </>
      )}

      {pages.map((p) => (
        <button
          key={p}
          onClick={() => go(p)}
          className={cn(
            'grid h-9 w-9 place-items-center rounded-full border text-sm transition-colors',
            p === page
              ? 'border-clay bg-clay text-white'
              : 'border-sand-300 text-ink hover:border-clay hover:text-clay',
          )}
        >
          {p}
        </button>
      ))}

      {pages[pages.length - 1] < totalPages && (
        <>
          {pages[pages.length - 1] < totalPages - 1 && <span className="px-1 text-ink-muted">…</span>}
          <button onClick={() => go(totalPages)} className="grid h-9 w-9 place-items-center rounded-full border border-sand-300 text-sm text-ink hover:border-clay hover:text-clay transition-colors">
            {totalPages}
          </button>
        </>
      )}

      <button
        onClick={() => go(page + 1)}
        disabled={page === totalPages}
        className="grid h-9 w-9 place-items-center rounded-full border border-sand-300 text-ink disabled:opacity-40 hover:border-clay hover:text-clay transition-colors"
      >
        <Next size={16} />
      </button>
    </nav>
  );
}
