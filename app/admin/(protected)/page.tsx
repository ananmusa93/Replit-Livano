import Link from 'next/link';
import {
  Ban,
  ShieldCheck,
  Package,
  FolderTree,
  Layers,
  SlidersHorizontal,
  LayoutTemplate,
  FileText,
  Newspaper,
  Image as ImageIcon,
  Search,
  Languages,
  Megaphone,
  ShoppingBag,
  Users,
  BarChart3,
  Settings,
  Heart,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { requireAdmin } from '@/lib/auth/admin';
import { hasCapability, roleLabel } from '@/lib/config/permissions';
import { overviewModulesForRole, type OverviewModule } from '@/lib/config/admin-nav';
import { pick, cn } from '@/lib/utils';

// Auth-gated: must run the guard on every request (never serve a static cache).
export const dynamic = 'force-dynamic';

/** Icon per module key (overview cards only; the sidebar is text). */
const ICONS: Record<string, LucideIcon> = {
  products: Package,
  categories: FolderTree,
  collections: Layers,
  configurator: SlidersHorizontal,
  homepage: LayoutTemplate,
  pages: FileText,
  'all-pages': FileText,
  landing: LayoutTemplate,
  blog: Newspaper,
  wishlist: Heart,
  reviews: Star,
  media: ImageIcon,
  seo: Search,
  'seo-dashboard': Search,
  redirects: Search,
  translations: Languages,
  marketing: Megaphone,
  promotions: Megaphone,
  campaigns: Megaphone,
  discounts: Megaphone,
  orders: ShoppingBag,
  customers: Users,
  analytics: BarChart3,
  settings: Settings,
  'settings-general': Settings,
  'settings-branding': Settings,
  'settings-contact': Settings,
  'settings-shipping': Settings,
  'settings-checkout': Settings,
  'settings-social': Settings,
  'settings-seo': Settings,
  system: ShieldCheck,
  users: Users,
  roles: ShieldCheck,
  permissions: ShieldCheck,
  activity: ShieldCheck,
  health: ShieldCheck,
};

function ModuleCard({ m }: { m: OverviewModule }) {
  const Icon = ICONS[m.key] ?? Package;
  const inner = (
    <>
      <div className="mb-3 flex items-center justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-lg bg-sand-200 text-ink">
          <Icon size={20} />
        </span>
        {m.soon ? (
          <span className="rounded-full bg-sand-200 px-2 py-0.5 text-[11px] font-medium text-ink-muted">Soon</span>
        ) : (
          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Live</span>
        )}
      </div>
      <h3 className="text-base font-semibold text-ink">{m.label}</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink-muted">{m.description}</p>
      <span className="mt-3 inline-block text-[11px] uppercase tracking-wide text-ink-muted/70">{m.section}</span>
    </>
  );

  const cardCls = 'block rounded-xl border border-sand-300 bg-white p-5 shadow-sm transition-shadow';
  if (m.soon) {
    return (
      <div className={cn(cardCls, 'opacity-75')} aria-disabled="true">
        {inner}
      </div>
    );
  }
  return (
    <Link href={m.href} prefetch className={cn(cardCls, 'hover:border-clay/40 hover:shadow-md')}>
      {inner}
    </Link>
  );
}

export default async function AdminOverview({
  searchParams,
}: {
  searchParams: { forbidden?: string };
}) {
  const { profile } = await requireAdmin();
  const name = profile.fullName?.trim() || profile.email || '';
  const modules = overviewModulesForRole((cap) => hasCapability(profile.role, cap));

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
          permissions are ready. Live modules are clickable; the rest open up in build order.
        </div>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-muted">Modules</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <ModuleCard key={m.key} m={m} />
          ))}
        </div>
      </section>
    </div>
  );
}
