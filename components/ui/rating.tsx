import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Rating({
  value,
  count,
  className,
  size = 14,
}: {
  value: number;
  count?: number;
  className?: string;
  size?: number;
}) {
  const full = Math.round(value);
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <div className="flex">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            size={size}
            className={i < full ? 'fill-clay text-clay' : 'fill-sand-300 text-sand-300'}
          />
        ))}
      </div>
      {typeof count === 'number' && (
        <span className="text-xs text-ink-muted">({count})</span>
      )}
    </div>
  );
}
