import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export function Container({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('container mx-auto', className)}>{children}</div>;
}
