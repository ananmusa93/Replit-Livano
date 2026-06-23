import { Armchair } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({
  className,
  tone = 'ink',
}: {
  className?: string;
  tone?: 'ink' | 'light';
}) {
  const color = tone === 'light' ? 'text-white' : 'text-ink';
  return (
    <span className={cn('inline-flex items-center gap-2', color, className)}>
      <span className="grid h-9 w-9 place-items-center rounded-md border-2 border-current">
        <Armchair size={20} className="text-clay" />
      </span>
      <span className="leading-none">
        <span className="block font-serif text-xl font-semibold tracking-[0.25em]">LIVANO</span>
        <span className="block text-[0.55rem] tracking-[0.45em] text-clay">HOME</span>
      </span>
    </span>
  );
}
