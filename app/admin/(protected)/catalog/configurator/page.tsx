import Link from 'next/link';
import { Palette, Ruler, PlusCircle, FileText, ChevronLeft } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';

// Auth-gated: run the guard on every request.
export const dynamic = 'force-dynamic';

/**
 * Configurator hub — the standalone option-engine. Layer-1 global libraries:
 * Fabric Catalogs, Size Engines and Add-ons. Products attach these via their
 * Configurator tab (Phase 3); the storefront renders only what a product allows.
 */

const ITEMS: { title: string; desc: string; href: string; Icon: typeof Palette }[] = [
  {
    title: 'Fabric Catalogs',
    desc: 'Fabric families and their colours — swatches, price adjustments and stock.',
    href: '/admin/catalog/configurator/fabrics',
    Icon: Palette,
  },
  {
    title: 'Size Engines',
    desc: 'Reusable dimension engines (Bed, Sofa, Dining …) with widths, lengths and pricing.',
    href: '/admin/catalog/configurator/sizes',
    Icon: Ruler,
  },
  {
    title: 'Add-ons',
    desc: 'Global accessories (storage, mattress, lighting …) products can offer.',
    href: '/admin/catalog/configurator/addons',
    Icon: PlusCircle,
  },
  {
    title: 'Product Info Templates',
    desc: 'Reusable information-tab sets (Bed, Sofa, Dining …) to apply to products.',
    href: '/admin/catalog/configurator/info-templates',
    Icon: FileText,
  },
];

export default async function ConfiguratorHub() {
  await requireCapability('catalog.view');

  return (
    <div className="space-y-8">
      <header>
        <div className="mb-2">
          <Link
            href="/admin/catalog"
            className="inline-flex items-center gap-1 text-sm text-ink-muted transition-colors hover:text-ink"
          >
            <ChevronLeft size={15} /> Catalog
          </Link>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Configurator</h1>
        <p className="mt-1 text-sm text-ink-muted">
          The global option libraries. Build these once, then attach them per product from the product’s Configurator tab.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            prefetch
            className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            <div className="h-full rounded-xl border border-sand-300 bg-white p-5 shadow-sm transition-colors hover:border-clay">
              <div className="mb-3 flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-sand-200 text-ink">
                  <item.Icon size={20} />
                </span>
                <ChevronLeft size={18} className="rotate-180 text-ink-muted" />
              </div>
              <h2 className="text-base font-semibold text-ink">{item.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
