'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { signOutAdmin } from '@/lib/auth/actions';
import { roleLabel } from '@/lib/config/permissions';
import { pick, cn } from '@/lib/utils';
import type { Profile } from '@/lib/supabase/types';

export type AdminNavItem = { label: string; href: string; soon: boolean };

function isActive(pathname: string, href: string) {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
}

/**
 * The admin chrome: brand topbar (with the signed-in user + sign-out), a side
 * nav on desktop and a horizontal nav on mobile. Uses plain next/link +
 * next/navigation (the admin is OUTSIDE next-intl).
 */
export function AdminShell({
  profile,
  nav,
  children,
}: {
  profile: Profile;
  nav: AdminNavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const displayName = profile.fullName?.trim() || profile.email || 'User';

  return (
    <div className="min-h-screen">
      {/* Topbar */}
      <header className="sticky top-0 z-30 border-b border-sand-300 bg-white/95 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-4 px-4 lg:px-6">
          <Link href="/admin" className="flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay">
            <span className="text-base font-bold tracking-tight text-ink">LIVANO</span>
            <span className="rounded bg-clay/10 px-1.5 py-0.5 text-[11px] font-semibold text-clay">Admin</span>
          </Link>

          <div className="flex items-center gap-3">
            <div className="hidden text-end sm:block">
              <div className="text-sm font-medium leading-tight text-ink">{displayName}</div>
              <div className="text-[11px] leading-tight text-ink-muted">{pick(roleLabel(profile.role), 'en')}</div>
            </div>
            <form action={signOutAdmin}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-1.5 text-sm text-ink transition-colors hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>

        {/* Mobile nav */}
        <nav className="flex gap-1 overflow-x-auto border-t border-sand-200 px-3 py-2 lg:hidden">
          {nav.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} compact />
          ))}
        </nav>
      </header>

      <div className="mx-auto flex max-w-[1400px]">
        {/* Desktop sidebar */}
        <aside className="hidden w-56 shrink-0 border-e border-sand-300 lg:block">
          <nav className="sticky top-14 flex flex-col gap-1 p-3">
            {nav.map((item) => (
              <NavLink key={item.href} item={item} active={isActive(pathname, item.href)} />
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

function NavLink({ item, active, compact }: { item: AdminNavItem; active: boolean; compact?: boolean }) {
  const base = cn(
    'flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay',
    compact && 'shrink-0 whitespace-nowrap',
    active ? 'bg-clay/10 font-semibold text-clay' : 'text-ink hover:bg-sand-200',
    item.soon && 'cursor-default opacity-60 hover:bg-transparent',
  );

  const content = (
    <>
      <span>{item.label}</span>
      {item.soon && <span className="rounded bg-sand-300 px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">Soon</span>}
    </>
  );

  if (item.soon) {
    return (
      <span className={base} aria-disabled="true" title="In development">
        {content}
      </span>
    );
  }

  return (
    <Link href={item.href} className={base} aria-current={active ? 'page' : undefined}>
      {content}
    </Link>
  );
}
