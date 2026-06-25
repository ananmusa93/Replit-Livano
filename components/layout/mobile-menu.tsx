'use client';

import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Link } from '@/lib/i18n/navigation';
import { LanguageSwitcher } from './language-switcher';
import { Logo } from '@/components/ui/logo';

type NavItem = { label: string; href: string };

export function MobileMenu({ items, closeLabel }: { items: NavItem[]; closeLabel: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Menu"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full text-ink hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
      >
        <Menu size={22} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-ink/40" onClick={() => setOpen(false)}>
          <nav
            className="absolute inset-y-0 end-0 flex w-72 max-w-[85%] flex-col gap-2 bg-sand-50 p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <Logo />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={closeLabel}
                className="grid h-9 w-9 place-items-center rounded-full hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                <X size={20} />
              </button>
            </div>
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-base text-ink hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-auto border-t border-sand-300 pt-4">
              <LanguageSwitcher />
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
