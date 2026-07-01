import Link from 'next/link';
import { Home, FileText, Newspaper, LayoutTemplate, ChevronLeft } from 'lucide-react';
import { requireCapability } from '@/lib/auth/admin';

// Auth-gated: run the guard on every request.
export const dynamic = 'force-dynamic';

/**
 * Website hub — entry point to the content editors. Blog is live; Homepage and
 * Pages follow in later sub-slices (mirrors the Catalog hub).
 */

const ITEMS: { title: string; desc: string; href?: string; Icon: typeof Home }[] = [
  { title: 'Homepage', desc: 'Hero, sections and merchandising blocks.', href: '/admin/website/homepage', Icon: Home },
  { title: 'Pages', desc: 'About, FAQ, contact and policy pages.', href: '/admin/website/pages', Icon: FileText },
  { title: 'Blog', desc: 'Articles and editorial content.', href: '/admin/website/blog', Icon: Newspaper },
  { title: 'Landing pages', desc: 'Campaign and seasonal pages.', href: '/admin/website/landing', Icon: LayoutTemplate },
];

export default async function WebsiteHub() {
  await requireCapability('content.manage');

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Pages</h1>
        <p className="mt-1 text-sm text-ink-muted">Manage the homepage, static pages, blog and landing pages.</p>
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
                  <span className="rounded-full bg-sand-200 px-2 py-0.5 text-[11px] font-medium text-ink-muted">
                    Soon
                  </span>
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
