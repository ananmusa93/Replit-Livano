import { cn } from '@/lib/utils';

/**
 * Canonical admin form primitives — one set of field styles + a11y wrappers so
 * every editor looks and behaves identically (phase1.md "consistent design
 * language and reusable component system"). Pure presentational (no hooks) → safe
 * in any tree; controlled by the parent via `onChange`.
 *
 * Bilingual content fields live in {@link ./bilingual-input}; re-exported here so
 * editors import all field types from one module.
 */

export const labelCls = 'mb-1.5 block text-sm font-medium text-ink';
export const inputCls =
  'w-full rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay disabled:cursor-not-allowed disabled:bg-sand-100 disabled:text-ink-muted';

/** Label + hint/error shell. Wraps the control in a <label> for implicit a11y. */
export function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      {label && (
        <span className={labelCls}>
          {label}
          {required && <span className="text-clay"> *</span>}
        </span>
      )}
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-red-600">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-muted">{hint}</span>
      ) : null}
    </label>
  );
}

const errorRing = 'border-red-400 focus:border-red-400 focus:ring-red-400';

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  required,
  hint,
  error,
  type = 'text',
  dir,
  name,
  disabled,
  onBlur,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  type?: string;
  dir?: 'ltr' | 'rtl';
  name?: string;
  disabled?: boolean;
  onBlur?: () => void;
}) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <input
        type={type}
        dir={dir}
        name={name}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={cn(inputCls, error && errorRing)}
      />
    </Field>
  );
}

/** Numeric field: keeps the raw string (so it can be empty); caller parses. */
export function NumberField({
  label,
  value,
  onChange,
  placeholder,
  required,
  hint,
  error,
  name,
  disabled,
  min,
  max,
  step,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  name?: string;
  disabled?: boolean;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <input
        type="number"
        inputMode="decimal"
        name={name}
        value={value}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        dir="ltr"
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, error && errorRing)}
      />
    </Field>
  );
}

export function TextareaField({
  label,
  value,
  onChange,
  placeholder,
  required,
  hint,
  error,
  rows = 4,
  dir,
  name,
  disabled,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  rows?: number;
  dir?: 'ltr' | 'rtl';
  name?: string;
  disabled?: boolean;
}) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <textarea
        rows={rows}
        dir={dir}
        name={name}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, 'resize-y', error && errorRing)}
      />
    </Field>
  );
}

export type SelectOption = { value: string; label: string };

export function SelectField({
  label,
  value,
  onChange,
  options,
  required,
  hint,
  error,
  name,
  disabled,
}: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  options: SelectOption[];
  required?: boolean;
  hint?: string;
  error?: string;
  name?: string;
  disabled?: boolean;
}) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      <select
        name={name}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, error && errorRing)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** A labelled checkbox row (boolean flags: featured, best-seller, noindex…). */
export function Toggle({
  label,
  description,
  checked,
  onChange,
  disabled,
  name,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  name?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        name={name}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
      />
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-ink-muted">{description}</span>}
      </span>
    </label>
  );
}

export { BilingualInput, BilingualTextarea } from './bilingual-input';
