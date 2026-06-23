import { Link } from '@/lib/i18n/navigation';
import { cn } from '@/lib/utils';

export function SectionHeading({
  title,
  subtitle,
  action,
  align = 'center',
  className,
}: {
  title: string;
  subtitle?: string;
  action?: { label: string; href: string };
  align?: 'center' | 'start';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'mb-8 flex flex-col gap-2',
        align === 'center'
          ? 'items-center text-center'
          : 'items-start text-start sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="space-y-2">
        <h2 className="font-serif text-2xl text-ink sm:text-3xl md:text-4xl">{title}</h2>
        {subtitle && <p className="max-w-xl text-sm text-ink-muted">{subtitle}</p>}
      </div>
      {action && (
        <Link
          href={action.href}
          className="text-sm font-medium text-clay underline-offset-4 hover:underline"
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
