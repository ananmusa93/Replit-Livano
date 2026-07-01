import Link from 'next/link';
import { Settings, Mail, Truck, Share2, Search, Palette, CreditCard, ChevronLeft } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';

// Auth-gated: run the guard on every request.
export const dynamic = 'force-dynamic';

/**
 * Settings hub — entry to the per-area settings editors. General / Contact /
 * Shipping / Social / SEO are live; Branding + Checkout are placeholders (Soon)
 * until they have a data model.
 */

const ITEMS: { title: string; desc: string; href?: string; Icon: typeof Settings }[] = [
  { title: 'General', desc: 'Store name and basics.', href: '/admin/settings/general', Icon: Settings },
  { title: 'Branding', desc: 'Logo and brand assets.', Icon: Palette },
  { title: 'Contact', desc: 'Email, phone, WhatsApp and location.', href: '/admin/settings/contact', Icon: Mail },
  { title: 'Shipping', desc: 'Shipping fee and free-shipping threshold.', href: '/admin/settings/shipping', Icon: Truck },
  { title: 'Checkout', desc: 'Checkout and payment options.', Icon: CreditCard },
  { title: 'Social media', desc: 'Instagram, Facebook and TikTok links.', href: '/admin/settings/social', Icon: Share2 },
  { title: 'SEO defaults', desc: 'Site-wide search and social metadata.', href: '/admin/settings/seo', Icon: Search },
];

export default async function SettingsHub() {
  await requireCapability('settings.manage');

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">Store brand, contact, shipping, social and SEO defaults.</p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ITEMS.map((item) => {
          const card = (
            <div
              className={
                'h-full rounded-xl border border-sand-300 bg-white p-5 shadow-sm transition-colors ' +
                (item.href ? 'hover:border-clay' : 'opacity-70')
              }
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-sand-200 text-ink">
                  <item.Icon size={20} />
                </span>
                {item.href ? (
                  <ChevronLeft size={18} className="rotate-180 text-ink-muted" />
                ) : (
                  <span className="rounded-full bg-sand-200 px-2 py-0.5 text-[11px] font-medium text-ink-muted">Soon</span>
                )}
              </div>
              <h2 className="text-base font-semibold text-ink">{item.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">{item.desc}</p>
            </div>
          );
          return item.href ? (
            <Link
              key={item.title}
              href={item.href}
              prefetch
              className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
            >
              {card}
            </Link>
          ) : (
            <div key={item.title}>{card}</div>
          );
        })}
      </div>
    </div>
  );
}
