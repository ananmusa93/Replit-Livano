import type { ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { Locale } from '@/lib/i18n/routing';

/** Rounded white card wrapper for each configurator section. */
export function SectionCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-sand-200 bg-white p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

/** Numbered step header: "1. Size *". */
export function StepHeader({ n, title, required }: { n: number; title: string; required?: boolean }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <h2 className="text-lg font-semibold text-ink">
        <span className="me-1">{n}.</span> {title}
      </h2>
      {required && <span className="text-clay">*</span>}
    </div>
  );
}

/** Green confirmation pill: "Selected Size: 180 × 200 cm (King)". */
export function SelectedPill({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-emerald-50 px-4 py-3">
      <p className="text-sm text-ink">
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
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-xl border border-sand-300 bg-white px-4 py-3 pe-10 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-clay"
      >
        {placeholder && <option value="">{placeholder}</option>}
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

/** Yes / No toggle pair used by add-on rows. */
export function YesNoToggle({
  on,
  onChange,
  locale,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  locale: Locale;
}) {
  const yes = locale === 'he' ? 'כן' : 'Yes';
  const no = locale === 'he' ? 'לא' : 'No';
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => onChange(true)}
        className={`flex min-w-[80px] items-center justify-center gap-2 rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
          on
            ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
            : 'border-sand-200 bg-white text-ink hover:border-sand-400'
        }`}
      >
        {on && (
          <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-600 text-white">
            <Check className="h-3 w-3" strokeWidth={3} />
          </span>
        )}
        {yes}
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`flex min-w-[80px] items-center justify-center rounded-xl border-2 px-4 py-2.5 text-sm font-semibold transition ${
          !on
            ? 'border-ink bg-white text-ink'
            : 'border-sand-200 bg-white text-ink hover:border-sand-400'
        }`}
      >
        {no}
      </button>
    </div>
  );
}
