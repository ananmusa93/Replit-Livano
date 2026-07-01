'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, Loader2, ImageOff } from 'lucide-react';
import { StoreImage } from '@/components/ui/store-image';
import { pick, type LocalizedText } from '@/lib/utils';
import type { CategoryOption, ProductMediaMatch } from '@/lib/server/admin/product-media';

/**
 * "Find product photos" filter — category dropdown + live product (name/SKU) search.
 * Picking a product deep-links the Media page to that product's photo set. Purely a
 * navigator: the server page renders the selected product's images.
 */

const inputCls =
  'w-full rounded-lg border border-sand-300 bg-white py-2 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay';

function label(name: LocalizedText): string {
  return pick(name, 'en') || pick(name, 'he') || '(product)';
}

export function ProductPhotoFinder({
  categories,
  activeCategory,
  activeProduct,
}: {
  categories: CategoryOption[];
  activeCategory: string;
  activeProduct: { id: string; label: string; sku: string | null } | null;
}) {
  const router = useRouter();
  const [category, setCategory] = useState(activeCategory);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductMediaMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Debounced product search (name / SKU), scoped to the chosen category.
  useEffect(() => {
    const term = query.trim();
    if (!term && !category) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      const sp = new URLSearchParams();
      if (term) sp.set('q', term);
      if (category) sp.set('category', category);
      fetch(`/api/admin/media/products?${sp.toString()}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((j) => {
          if (!cancelled) {
            setResults(Array.isArray(j.products) ? j.products : []);
            setOpen(true);
          }
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, category]);

  // Close the dropdown on outside click.
  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const selectProduct = (id: string) => {
    const sp = new URLSearchParams();
    sp.set('product', id);
    if (category) sp.set('category', category);
    router.push(`/admin/media?${sp.toString()}`);
  };

  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-4">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-ink">Find product photos</h2>
        <span className="text-xs text-ink-muted">Filter by category, then search a product by name or SKU.</span>
      </div>

      <div className="flex flex-wrap items-start gap-3">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay"
          aria-label="Category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {label(c.name)}
            </option>
          ))}
        </select>

        <div ref={boxRef} className="relative min-w-[240px] flex-1">
          <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => results.length && setOpen(true)}
            placeholder="Product name or SKU…"
            className={inputCls}
          />
          {loading && <Loader2 size={15} className="absolute end-3 top-1/2 -translate-y-1/2 animate-spin text-ink-muted" />}

          {open && results.length > 0 && (
            <ul className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-xl border border-sand-200 bg-white p-1 shadow-xl">
              {results.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => selectProduct(p.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-start transition-colors hover:bg-sand-100"
                  >
                    <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded border border-sand-200 bg-sand-100 text-ink-muted">
                      {p.imagePath ? <StoreImage path={p.imagePath} alt="" fill context="thumb" className="object-cover" /> : <ImageOff size={13} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ink">{label(p.name)}</span>
                      {p.sku && <span className="block truncate text-xs text-ink-muted" dir="ltr">SKU: {p.sku}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {open && !loading && results.length === 0 && (query.trim() || category) && (
            <div className="absolute z-20 mt-1 w-full rounded-xl border border-sand-200 bg-white px-3 py-2 text-sm text-ink-muted shadow-xl">
              No products match.
            </div>
          )}
        </div>

        {activeProduct && (
          <button
            type="button"
            onClick={() => router.push('/admin/media')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-clay bg-clay/10 px-3 py-2 text-sm text-clay transition-colors hover:bg-clay/20"
          >
            {activeProduct.label}
            {activeProduct.sku ? ` · ${activeProduct.sku}` : ''}
            <X size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
