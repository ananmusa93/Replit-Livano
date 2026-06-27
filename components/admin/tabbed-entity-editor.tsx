'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';

/**
 * Tabbed editor shell (phase1.md "Editor Experience"): a clean underline tab bar
 * with an optional right rail (publishing controls) — used by every entity editor
 * so Products/Categories/Pages/… share one editing layout.
 *
 * IMPORTANT: every tab panel stays MOUNTED (inactive ones are `hidden`), so the
 * controlled inputs across all tabs keep their state and ONE save submits the
 * whole entity. The parent owns the form state + save; this is layout only.
 */

export type EditorTab = {
  key: string;
  label: string;
  content: React.ReactNode;
  /** Optional count/dot on the tab (e.g. number of images, validation errors). */
  badge?: string | number;
  /** Not-yet-built tab → shown disabled. */
  soon?: boolean;
};

export function TabbedEntityEditor({
  tabs,
  defaultTab,
  header,
  aside,
  footer,
}: {
  tabs: EditorTab[];
  defaultTab?: string;
  /** Title row + breadcrumbs/back link. */
  header?: React.ReactNode;
  /** Right-rail content on desktop (typically <PublishControls/>). */
  aside?: React.ReactNode;
  /** Sticky action bar (mobile) or any footer content. */
  footer?: React.ReactNode;
}) {
  const firstEnabled = tabs.find((t) => !t.soon)?.key ?? tabs[0]?.key;
  const [active, setActive] = useState(defaultTab ?? firstEnabled);

  return (
    <div className="space-y-6">
      {header}

      <div className="flex flex-col gap-6 lg:flex-row">
        <div className="min-w-0 flex-1">
          <nav role="tablist" className="flex gap-1 overflow-x-auto border-b border-sand-200">
            {tabs.map((t) => {
              const isActive = active === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  disabled={t.soon}
                  onClick={() => !t.soon && setActive(t.key)}
                  className={cn(
                    'relative flex items-center gap-1.5 whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay',
                    t.soon
                      ? 'cursor-default text-ink-muted/50'
                      : isActive
                        ? 'text-clay'
                        : 'text-ink-muted hover:text-ink',
                  )}
                >
                  {t.label}
                  {t.badge != null && (
                    <span className="rounded-full bg-sand-200 px-1.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                      {t.badge}
                    </span>
                  )}
                  {t.soon && (
                    <span className="rounded bg-sand-200 px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                      Soon
                    </span>
                  )}
                  {isActive && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-clay" />}
                </button>
              );
            })}
          </nav>

          <div className="pt-6">
            {tabs.map((t) => (
              <div key={t.key} role="tabpanel" hidden={active !== t.key} className="space-y-6">
                {t.content}
              </div>
            ))}
          </div>
        </div>

        {aside && <aside className="w-full shrink-0 lg:w-72">{aside}</aside>}
      </div>

      {footer}
    </div>
  );
}
