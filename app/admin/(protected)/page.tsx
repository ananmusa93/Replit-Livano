import {
  ShoppingBag,
  Users,
  Package,
  LayoutTemplate,
  SlidersHorizontal,
  FileText,
  ShieldCheck,
  Ban,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin';
import { hasCapability, roleLabel, type Capability } from '@/lib/config/permissions';
import { pick } from '@/lib/utils';

// Auth-gated: must run the guard on every request (never serve a static cache).
export const dynamic = 'force-dynamic';

type ModuleCard = {
  title: string;
  desc: string;
  phase: string;
  cap: Capability;
  Icon: typeof ShoppingBag;
};

const MODULES: ModuleCard[] = [
  { title: 'Orders', desc: 'Order list, order details and statuses', phase: 'Phase 1 — next up', cap: 'orders.view', Icon: ShoppingBag },
  { title: 'Customers', desc: 'Customer records, order history and leads', phase: 'Phase 1', cap: 'customers.view', Icon: Users },
  { title: 'Catalog', desc: 'Products, categories, collections and images', phase: 'Phase 2', cap: 'catalog.view', Icon: Package },
  { title: 'Site content', desc: 'Banners, testimonials, Instagram, blog and more', phase: 'Phase 3', cap: 'content.manage', Icon: LayoutTemplate },
  { title: 'Product configurator', desc: 'Edit customization options and fabrics', phase: 'Phase 4', cap: 'catalog.manage', Icon: SlidersHorizontal },
  { title: 'Pages', desc: 'About, FAQ, contact and policies', phase: 'Phase 5', cap: 'pages.manage', Icon: FileText },
];

export default async function AdminOverview({
  searchParams,
}: {
  searchParams: { forbidden?: string };
}) {
  const { profile } = await requireAdmin();
  const name = profile.fullName?.trim() || profile.email || '';
  const cards = MODULES.filter((m) => hasCapability(profile.role, m.cap));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Welcome{name ? `, ${name}` : ''}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Role: {pick(roleLabel(profile.role), 'en')}
        </p>
      </header>

      {searchParams?.forbidden && (
        <div role="alert" className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <Ban size={16} />
          You don&apos;t have permission to access that area.
        </div>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />
        <div className="text-sm text-emerald-800">
          <span className="font-semibold">Foundation is live.</span> Authentication, roles and
          permissions are ready. The modules below open up in build order.
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-muted">
          Modules
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((m) => (
            <div
              key={m.title}
              className="rounded-xl border border-sand-300 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-sand-200 text-ink">
                  <m.Icon size={20} />
                </span>
                <span className="rounded-full bg-sand-200 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                  {m.phase}
                </span>
              </div>
              <h3 className="text-base font-semibold text-ink">{m.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
