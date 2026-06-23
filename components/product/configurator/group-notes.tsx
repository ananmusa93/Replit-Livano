'use client';

import type { NotesGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { Pencil } from 'lucide-react';
import { pick } from '@/lib/utils';

export function GroupNotes({
  group,
  value,
  onChange,
  locale,
}: {
  group: NotesGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
}) {
  const text = value.kind === 'notes' ? value.text : '';

  return (
    <section className="rounded-2xl border border-sand-200 bg-white p-4 sm:p-5">
      <header className="mb-3 flex items-center gap-2">
        <Pencil size={15} className="text-ink-muted" />
        <h2 className="text-base font-bold text-ink">{pick(group.title, locale)}</h2>
      </header>
      <textarea
        value={text}
        onChange={(e) => onChange({ kind: 'notes', text: e.target.value })}
        placeholder={group.placeholder ? pick(group.placeholder, locale) : ''}
        rows={3}
        className="w-full resize-none rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none"
      />
    </section>
  );
}
