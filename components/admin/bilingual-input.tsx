'use client';

import { cn } from '@/lib/utils';
import type { LocalizedText } from '@/lib/utils';

/**
 * Bilingual ({he,en}) field primitives — the canonical way every CMS editor
 * captures localized content. Hebrew renders RTL, English LTR, so authors edit
 * each language naturally. Reused across products, categories, pages, SEO, etc.
 */

const HE = 'עברית';
const EN = 'English';

function fieldShell(label: string | undefined, required: boolean | undefined, children: React.ReactNode) {
  return (
    <div>
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-ink">
          {label}
          {required && <span className="ms-0.5 text-red-500">*</span>}
        </span>
      )}
      <div className="grid gap-2 sm:grid-cols-2">{children}</div>
    </div>
  );
}

const inputCls =
  'w-full rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay';

export function BilingualInput({
  label,
  value,
  onChange,
  required,
  placeholder,
}: {
  label?: string;
  value: LocalizedText;
  onChange: (v: LocalizedText) => void;
  required?: boolean;
  placeholder?: string;
}) {
  return fieldShell(label, required, (
    <>
      <div>
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{HE}</span>
        <input
          dir="rtl"
          className={inputCls}
          value={value.he}
          placeholder={placeholder}
          onChange={(e) => onChange({ ...value, he: e.target.value })}
        />
      </div>
      <div>
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{EN}</span>
        <input
          dir="ltr"
          className={inputCls}
          value={value.en}
          placeholder={placeholder}
          onChange={(e) => onChange({ ...value, en: e.target.value })}
        />
      </div>
    </>
  ));
}

export function BilingualTextarea({
  label,
  value,
  onChange,
  required,
  rows = 4,
  placeholder,
}: {
  label?: string;
  value: LocalizedText;
  onChange: (v: LocalizedText) => void;
  required?: boolean;
  rows?: number;
  placeholder?: string;
}) {
  return fieldShell(label, required, (
    <>
      <div>
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{HE}</span>
        <textarea
          dir="rtl"
          rows={rows}
          className={cn(inputCls, 'resize-y')}
          value={value.he}
          placeholder={placeholder}
          onChange={(e) => onChange({ ...value, he: e.target.value })}
        />
      </div>
      <div>
        <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-ink-muted">{EN}</span>
        <textarea
          dir="ltr"
          rows={rows}
          className={cn(inputCls, 'resize-y')}
          value={value.en}
          placeholder={placeholder}
          onChange={(e) => onChange({ ...value, en: e.target.value })}
        />
      </div>
    </>
  ));
}
