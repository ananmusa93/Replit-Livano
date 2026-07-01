'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, Menu, X, ChevronDown, ChevronRight } from 'lucide-react';
import { signOutAdmin } from '@/lib/auth/actions';
import { roleLabel } from '@/lib/config/permissions';
import { pick, cn } from '@/lib/utils';
import { NavIcon } from '@/components/admin/admin-icons';
import type { AdminSection, AdminModule } from '@/lib/config/admin-nav';
import type { Profile } from '@/lib/supabase/types';

/**
 * The admin chrome — a WordPress-style hierarchical navigation:
 *   • Dark side rail (Livano palette) with icon + label per section.
 *   • The section containing the current route auto-expands its children inline.
 *   • Hovering a collapsed section reveals a flyout of its children (rendered in a
 *     portal so it escapes the rail's own scroll region).
 *   • Clicking a parent opens its overview; clicking a child opens that page.
 *   • Not-yet-built modules render disabled ("Soon").
 *   • Mobile: a modal drawer (focus-trapped, Esc-dismissable) with the full tree.
 * Uses plain next/link + next/navigation (the admin is OUTSIDE next-intl).
 */

const SIDE_BG = '#1F2937';
const BORDER = '#374151';

/** How well `href` matches the current path (longer = more specific). -1 = no match. */
function matchLen(pathname: string, href: string): number {
  if (pathname === href) return href.length;
  if (pathname.startsWith(href + '/')) return href.length;
  return -1;
}

/** Resolve the active node by the LONGEST matching href across sections AND children. */
function resolveActive(pathname: string, nav: AdminSection[]): { sectionKey: string | null; href: string | null } {
  let best = { sectionKey: null as string | null, href: null as string | null, len: -1 };
  for (const s of nav) {
    const sLen = matchLen(pathname, s.href);
    if (sLen > best.len) best = { sectionKey: s.key, href: s.href, len: sLen };
    for (const c of s.children ?? []) {
      const cLen = matchLen(pathname, c.href);
      if (cLen > best.len) best = { sectionKey: s.key, href: c.href, len: cLen };
    }
  }
  return { sectionKey: best.sectionKey, href: best.href };
}

type FlyoutState = { section: AdminSection; top: number; left: number };

export function AdminShell({
  profile,
  nav,
  children,
}: {
  profile: Profile;
  nav: AdminSection[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [flyout, setFlyout] = useState<FlyoutState | null>(null);
  // Manual expand/collapse overrides (undefined = follow the active route).
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  const active = resolveActive(pathname, nav);
  const displayName = profile.fullName?.trim() || profile.email || 'User';

  // Flyout hover-intent + lifecycle.
  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const openFlyout = (section: AdminSection, el: HTMLElement) => {
    cancelClose();
    const r = el.getBoundingClientRect();
    setFlyout({ section, top: r.top, left: r.right + 4 });
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setFlyout(null), 140);
  };
  // Close the flyout on navigation.
  useEffect(() => setFlyout(null), [pathname]);

  // Modal drawer: Escape, focus trap + restore, body-scroll lock.
  useEffect(() => {
    if (!mobileOpen) return;
    const prevActive = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const items = drawerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      (prevActive ?? triggerRef.current)?.focus();
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen flex-col">
      {/* Topbar */}
      <header className="sticky top-0 z-30 border-b border-sand-300 bg-white/95 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-4 px-4 lg:px-6">
          <div className="flex items-center gap-2">
            <button
              ref={triggerRef}
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              className="rounded-lg border border-sand-300 p-1.5 text-ink transition-colors hover:bg-sand-200 lg:hidden"
            >
              <Menu size={18} />
            </button>
            <Link href="/admin" className="flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay">
              <span className="text-base font-bold tracking-tight text-ink">LIVANO</span>
              <span className="rounded bg-clay/10 px-1.5 py-0.5 text-[11px] font-semibold text-clay">Admin</span>
            </Link>
          </div>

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
      </header>

      <div className="mx-auto flex w-full max-w-[1500px] flex-1">
        {/* Desktop sidebar — full height; the nav scrolls so a tall tree stays reachable. */}
        <aside className="hidden w-60 shrink-0 lg:block" style={{ backgroundColor: SIDE_BG }}>
          <nav
            className="sticky top-14 flex max-h-[calc(100vh-3.5rem)] flex-col gap-0.5 overflow-y-auto p-3"
            aria-label="Admin"
            onScroll={() => setFlyout(null)}
          >
            {nav.map((section) => (
              <SectionRow
                key={section.key}
                section={section}
                activeSectionKey={active.sectionKey}
                activeHref={active.href}
                expandedOverride={expanded[section.key]}
                onToggle={() =>
                  setExpanded((e) => ({ ...e, [section.key]: !(e[section.key] ?? active.sectionKey === section.key) }))
                }
                onOpenFlyout={openFlyout}
                onScheduleClose={scheduleClose}
              />
            ))}
          </nav>
        </aside>

        {/* Portal flyout (escapes the rail's scroll clip) */}
        {flyout &&
          createPortal(
            <div
              className="fixed z-50 min-w-[204px] rounded-xl border p-1.5 shadow-xl"
              style={{ top: flyout.top, left: flyout.left, backgroundColor: SIDE_BG, borderColor: BORDER }}
              onMouseEnter={cancelClose}
              onMouseLeave={scheduleClose}
            >
              <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-[#9CA3AF]">{flyout.section.label}</div>
              {flyout.section.children!.map((c) => (
                <ChildRow key={c.key} child={c} active={active.href === c.href} onNavigate={() => setFlyout(null)} />
              ))}
            </div>,
            document.body,
          )}

        {/* Mobile drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} aria-hidden="true" />
            <div
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-drawer-title"
              className="absolute inset-y-0 start-0 flex w-72 max-w-[85%] flex-col overflow-y-auto p-3"
              style={{ backgroundColor: SIDE_BG }}
            >
              <div className="mb-2 flex items-center justify-between px-1">
                <span id="admin-drawer-title" className="text-sm font-semibold text-white">
                  Menu
                </span>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-[#D1D5DB] transition-colors hover:bg-[#374151] hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
              {nav.map((section) => (
                <MobileSection key={section.key} section={section} activeHref={active.href} onNavigate={() => setMobileOpen(false)} />
              ))}
            </div>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 lg:p-8" style={{ backgroundColor: '#F8F6F3' }}>
          {children}
        </main>
      </div>
    </div>
  );
}

// ── Desktop section ──────────────────────────────────────────────────────────

const rowBase =
  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA7A36]';

function SectionRow({
  section,
  activeSectionKey,
  activeHref,
  expandedOverride,
  onToggle,
  onOpenFlyout,
  onScheduleClose,
}: {
  section: AdminSection;
  activeSectionKey: string | null;
  activeHref: string | null;
  expandedOverride?: boolean;
  onToggle: () => void;
  onOpenFlyout: (section: AdminSection, el: HTMLElement) => void;
  onScheduleClose: () => void;
}) {
  const hasChildren = !!section.children?.length;
  const isActiveSection = activeSectionKey === section.key;
  const childIsActive = section.children?.some((c) => c.href === activeHref) ?? false;
  const showSelf = activeHref === section.href && !childIsActive;
  const isExpanded = expandedOverride ?? isActiveSection; // manual override wins; else follow route
  const showFlyout = hasChildren && !isExpanded;

  const rowTone = showSelf
    ? 'bg-[#EA7A36] font-semibold text-white'
    : isActiveSection
      ? 'bg-[#374151] text-white'
      : 'text-[#D1D5DB] hover:bg-[#374151] hover:text-white';

  const iconLabel = (
    <>
      <NavIcon icon={section.icon} size={18} className="shrink-0" />
      <span className="flex-1 truncate">{section.label}</span>
    </>
  );

  // Soon section — disabled, no nav.
  if (section.soon) {
    return (
      <div>
        <span className={cn(rowBase, 'cursor-default text-[#9CA3AF]')} aria-disabled="true" title="In development">
          {iconLabel}
          <span className="rounded bg-[#374151] px-1.5 py-0.5 text-[10px] font-medium text-[#D1D5DB]">Soon</span>
        </span>
      </div>
    );
  }

  // Leaf section — the whole row navigates.
  if (!hasChildren) {
    return (
      <div>
        <Link href={section.href} prefetch className={cn(rowBase, rowTone)} aria-current={showSelf ? 'page' : undefined}>
          {iconLabel}
        </Link>
      </div>
    );
  }

  // Parent section — the label navigates; a separate chevron toggles expand/collapse.
  const hoverProps = showFlyout
    ? {
        onMouseEnter: (e: React.MouseEvent<HTMLElement>) => onOpenFlyout(section, e.currentTarget),
        onMouseLeave: onScheduleClose,
      }
    : {};

  return (
    <div>
      <div className={cn('flex items-center rounded-lg transition-colors', rowTone)} {...hoverProps}>
        <Link
          href={section.href}
          prefetch
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA7A36]"
          aria-current={showSelf ? 'page' : undefined}
        >
          {iconLabel}
        </Link>
        <button
          type="button"
          onClick={onToggle}
          aria-label={`${isExpanded ? 'Collapse' : 'Expand'} ${section.label}`}
          aria-expanded={isExpanded}
          className="shrink-0 rounded-lg px-2 py-2 text-[#9CA3AF] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA7A36]"
        >
          {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
      </div>

      {isExpanded && (
        <div className="ms-4 mt-0.5 space-y-0.5 border-s py-0.5 ps-2" style={{ borderColor: BORDER }}>
          {section.children!.map((c) => (
            <ChildRow key={c.key} child={c} active={activeHref === c.href} />
          ))}
        </div>
      )}
    </div>
  );
}

function ChildRow({ child, active, onNavigate }: { child: AdminModule; active: boolean; onNavigate?: () => void }) {
  const cls = cn(
    'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA7A36]',
    active ? 'bg-[#EA7A36] font-semibold text-white' : 'text-[#D1D5DB] hover:bg-[#374151] hover:text-white',
    child.soon && 'cursor-default text-[#9CA3AF] hover:bg-transparent hover:text-[#9CA3AF]',
  );
  const content = (
    <>
      <NavIcon icon={child.icon} size={15} className="shrink-0" />
      <span className="flex-1 truncate">{child.label}</span>
      {child.soon && <span className="rounded bg-[#374151] px-1.5 py-0.5 text-[9.5px] font-medium text-[#D1D5DB]">Soon</span>}
    </>
  );
  if (child.soon) {
    return (
      <span className={cls} aria-disabled="true" title="In development">
        {content}
      </span>
    );
  }
  return (
    <Link href={child.href} prefetch className={cls} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
      {content}
    </Link>
  );
}

// ── Mobile section (full tree, always expanded) ──────────────────────────────

function MobileSection({
  section,
  activeHref,
  onNavigate,
}: {
  section: AdminSection;
  activeHref: string | null;
  onNavigate: () => void;
}) {
  const parentCls = cn(
    rowBase,
    activeHref === section.href ? 'bg-[#EA7A36] font-semibold text-white' : 'text-[#D1D5DB] hover:bg-[#374151] hover:text-white',
    section.soon && 'cursor-default text-[#9CA3AF]',
  );
  return (
    <div className="mb-0.5">
      {section.soon ? (
        <span className={parentCls} aria-disabled="true">
          <NavIcon icon={section.icon} size={18} className="shrink-0" />
          <span className="flex-1 truncate">{section.label}</span>
          <span className="rounded bg-[#374151] px-1.5 py-0.5 text-[10px] font-medium text-[#D1D5DB]">Soon</span>
        </span>
      ) : (
        <Link href={section.href} prefetch onClick={onNavigate} className={parentCls}>
          <NavIcon icon={section.icon} size={18} className="shrink-0" />
          <span className="flex-1 truncate">{section.label}</span>
        </Link>
      )}
      {!!section.children?.length && (
        <div className="ms-4 mt-0.5 space-y-0.5 border-s ps-2" style={{ borderColor: BORDER }}>
          {section.children.map((c) => {
            const cls = cn(
              'flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
              activeHref === c.href ? 'bg-[#EA7A36] font-semibold text-white' : 'text-[#D1D5DB] hover:bg-[#374151] hover:text-white',
              c.soon && 'cursor-default text-[#9CA3AF]',
            );
            return c.soon ? (
              <span key={c.key} className={cls} aria-disabled="true">
                <NavIcon icon={c.icon} size={15} className="shrink-0" />
                <span className="flex-1 truncate">{c.label}</span>
                <span className="rounded bg-[#374151] px-1.5 py-0.5 text-[9.5px] font-medium text-[#D1D5DB]">Soon</span>
              </span>
            ) : (
              <Link key={c.key} href={c.href} prefetch onClick={onNavigate} className={cls}>
                <NavIcon icon={c.icon} size={15} className="shrink-0" />
                <span className="flex-1 truncate">{c.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
