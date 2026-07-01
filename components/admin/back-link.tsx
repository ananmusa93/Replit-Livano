import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

/**
 * Shared "Back" affordance for editor/detail pages — every editor links clearly
 * back to its section overview (never forces a trip to the Dashboard). Server-safe
 * (plain Link), usable from both server and client components.
 */
export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-1.5 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
    >
      <ArrowLeft size={15} /> {label}
    </Link>
  );
}
