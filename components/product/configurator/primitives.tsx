import type { ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';

/** Rounded white card wrapper for non-collapsible sections (e.g. Notes). */
export function SectionCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-sand-200 bg-white p-4 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

/** Numbered, collapsible configurator card with a collapsed summary line. */
export function CollapsibleCard({
  n,
  title,
  required,
  summary,
  open,
  onToggle,
  children,
}: {
  n: number;
  title: string;
  required?: boolean;
  summary?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-sand-200 bg-white transition-shadow hover:shadow-sm">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors hover:bg-sand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay sm:px-6 sm:py-4"
      >
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-ink sm:text-lg">
            <span className="me-1">{n}.</span>
            {title}
            {required && <span className="ms-1 text-clay">*</span>}
          </h2>
          {!open && summary && (
            <p className="mt-1 truncate text-sm font-medium text-emerald-700">{summary}</p>
          )}
        </div>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="px-4 pb-4 sm:px-6 sm:pb-6">{children}</div>}
    </div>
  );
}

/** Green confirmation pill: "Selected Size: 180 × 200 cm (King)". */
export function SelectedPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-4 py-3">
      <p className="min-w-0 flex-1 text-sm text-ink">
        <span className="font-semibold">{label}:</span>{' '}
        <span className="text-emerald-700">{value}</span>
      </p>
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-600 text-white">
        <Check className="h-4 w-4" strokeWidth={3} />
      </span>
    </div>
  );
}

/** Styled native select with a custom chevron (RTL-aware). */
export function FancySelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  const isEmpty = value === '';
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full cursor-pointer appearance-none rounded-xl border border-sand-300 bg-white px-4 py-3 pe-10 text-sm font-medium transition-colors hover:border-sand-400 focus:outline-none focus:ring-2 focus:ring-clay ${
          isEmpty ? 'text-ink-muted' : 'text-ink'
        }`}
      >
        {placeholder && (
          <option value="" disabled hidden>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
    </div>
  );
}

/** Tri-state Yes / No toggle (undefined = not chosen yet). */
export function YesNoToggle({
  value,
  onChange,
  locale,
  yesLabel,
}: {
  value: 'yes' | 'no' | undefined;
  onChange: (v: 'yes' | 'no') => void;
  locale: Locale;
  yesLabel?: string;
}) {
  const isYes = value === 'yes';
  const isNo = value === 'no';
  const yes = isYes ? (locale === 'he' ? 'כן' : 'Yes') : yesLabel ?? (locale === 'he' ? 'כן' : 'Yes');
  const no = locale === 'he' ? 'לא' : 'No';
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => onChange('yes')}
        className={`flex min-w-[88px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 ${
          isYes
            ? 'border-emerald-600 bg-emerald-50 text-emerald-700 shadow-sm'
            : 'border-sand-200 bg-white text-ink hover:border-emerald-600/40 hover:bg-emerald-50/40'
        }`}
      >
        {isYes && (
          <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-600 text-white">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        )}
        {yes}
      </button>
      <button
        type="button"
        onClick={() => onChange('no')}
        className={`flex min-w-[80px] items-center justify-center rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 ${
          isNo
            ? 'border-ink bg-white text-ink shadow-sm'
            : 'border-sand-200 bg-white text-ink hover:border-ink/40 hover:bg-sand-100'
        }`}
      >
        {no}
      </button>
    </div>
  );
}
