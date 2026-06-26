'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { StoreImage } from '@/components/ui/store-image';

export type HotspotView = {
  id: string;
  xPct: number;
  yPct: number;
  product: { slug: string; name: string; price: string; image: string };
};

export function ShopByLookInteractive({
  title,
  image,
  hotspots,
  viewProductLabel,
}: {
  title: string;
  image: string;
  hotspots: HotspotView[];
  viewProductLabel: string;
}) {
  const [active, setActive] = useState<string | null>(null);

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-ink">
      <StoreImage path={image} alt={title} fill sizes="100vw" className="object-cover" />

      {hotspots.map((h) => (
        <div key={h.id} className="absolute" style={{ left: `${h.xPct}%`, top: `${h.yPct}%` }}>
          <button
            type="button"
            aria-label={h.product.name}
            onClick={() => setActive((cur) => (cur === h.id ? null : h.id))}
            className="grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-lg ring-4 ring-white/40 transition-transform hover:scale-110"
          >
            <Plus size={16} className={active === h.id ? 'rotate-45 transition-transform' : 'transition-transform'} />
          </button>

          {active === h.id && (
            <div className="absolute bottom-full left-1/2 z-10 mb-3 w-56 -translate-x-1/2 overflow-hidden rounded-xl bg-white shadow-xl">
              <div className="relative aspect-video bg-sand-100">
                <StoreImage path={h.product.image} alt={h.product.name} fill sizes="224px" className="object-cover" />
              </div>
              <div className="space-y-1 p-3 text-center">
                <p className="line-clamp-1 text-sm font-medium text-ink">{h.product.name}</p>
                <p className="text-sm font-semibold text-clay">{h.product.price}</p>
                <Link
                  href={`/product/${h.product.slug}`}
                  className="mt-1 inline-block w-full rounded-full bg-clay px-3 py-2 text-xs font-medium text-white hover:bg-clay-dark"
                >
                  {viewProductLabel}
                </Link>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
