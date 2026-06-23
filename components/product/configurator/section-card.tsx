import type { ReactNode } from 'react';
import { Check } from 'lucide-react';

/**
 * Numbered configurator section card (matches the mockup): number badge + title
 * + required asterisk in the header, optional green "selected" confirmation bar,
 * then the section body.
 */
export function SectionCard({
  step,
  title,
  required,
  complete,
  confirmation,
  confirmationLabel,
  children,
}: {
  step: number;
  title: string;
  required?: boolean;
  complete?: boolean;
  confirmation?: string | null;
  confirmationLabel?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-sand-200 bg-white p-4 sm:p-5">
      <header className="mb-4 flex items-center gap-2">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-sand-100 text-sm font-bold text-ink">
          {step}
        </span>
        <h2 className="text-base font-bold text-ink">
          {title}
          {required && <span className="text-clay"> *</span>}
        </h2>
      </header>

      {confirmation && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm">
          <span className="text-emerald-800">
            {confirmationLabel && <span className="text-emerald-600">{confirmationLabel}: </span>}
            <span className="font-semibold">{confirmation}</span>
          </span>
          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
            <Check size={12} />
          </span>
        </div>
      )}

      {children}
    </section>
  );
}
