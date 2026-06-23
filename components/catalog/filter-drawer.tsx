'use client';

import { useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { FilterSidebar } from './filter-sidebar';

interface Props {
  promo: string;
  minPrice: number;
  maxPrice: number;
  isRtl: boolean;
  t: Parameters<typeof FilterSidebar>[0]['t'] & { openFilters: string };
}

export function FilterDrawer({ promo, minPrice, maxPrice, isRtl, t }: Props) {
  const [open, setOpen] = useState(false);
  const { openFilters, ...sidebarT } = t;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 rounded-full border border-sand-300 px-4 py-2 text-sm text-ink hover:border-clay hover:text-clay transition-colors"
      >
        <SlidersHorizontal size={15} />
        {openFilters}
        {(promo || minPrice > 0 || maxPrice < 99999) && (
          <span className="h-5 w-5 rounded-full bg-clay text-white text-xs grid place-items-center">
            !
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <aside className={`relative z-10 flex h-full w-72 flex-col bg-white p-6 shadow-2xl overflow-y-auto ${isRtl ? 'me-auto' : 'ms-auto'}`}>
            <button
              onClick={() => setOpen(false)}
              className="absolute end-4 top-4 grid h-8 w-8 place-items-center rounded-full hover:bg-sand-100 text-ink"
            >
              <X size={16} />
            </button>
            <div className="mt-8">
              <FilterSidebar
                promo={promo}
                minPrice={minPrice}
                maxPrice={maxPrice}
                isRtl={isRtl}
                t={sidebarT}
              />
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
