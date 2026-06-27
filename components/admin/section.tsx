'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * A titled white card used to group fields inside an editor (extracted from the
 * original product form so every editor renders the same section chrome).
 * Optionally collapsible — secondary sections (SEO, advanced) can default closed.
 */
export function Section({
  title,
  description,
  children,
  defaultOpen = true,
  collapsible = false,
  actions,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  collapsible?: boolean;
  /** Optional controls rendered on the header's end side (non-collapsible only). */
  actions?: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const headerInner = (
    <>
      <div>
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-ink-muted">{description}</p>}
      </div>
      {collapsible ? (
        <ChevronDown size={18} className={cn('shrink-0 text-ink-muted transition-transform', open && 'rotate-180')} />
      ) : (
        actions ?? null
      )}
    </>
  );

  return (
    <section className="rounded-2xl border border-sand-200 bg-white">
      {collapsible ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay"
        >
          {headerInner}
        </button>
      ) : (
        <div className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start">{headerInner}</div>
      )}
      {open && <div className="space-y-5 border-t border-sand-100 px-5 py-5">{children}</div>}
    </section>
  );
}
