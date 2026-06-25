'use client';

import { useLocale } from 'next-intl';
import { usePathname, Link } from '@/lib/i18n/navigation';
import { cn } from '@/lib/utils';

export function LanguageSwitcher({ className }: { className?: string }) {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div className={cn('flex items-center gap-1 text-sm', className)}>
      <Link
        href={pathname}
        locale="he"
        className={cn('rounded px-1 transition-colors hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay', locale === 'he' ? 'font-semibold text-clay' : 'text-ink-muted')}
      >
        עב
      </Link>
      <span className="text-sand-400">|</span>
      <Link
        href={pathname}
        locale="en"
        className={cn('rounded px-1 transition-colors hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay', locale === 'en' ? 'font-semibold text-clay' : 'text-ink-muted')}
      >
        EN
      </Link>
    </div>
  );
}
