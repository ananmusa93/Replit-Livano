'use client';

import type { NotesGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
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
    <textarea
      value={text}
      onChange={(e) => onChange({ kind: 'notes', text: e.target.value })}
      placeholder={group.placeholder ? pick(group.placeholder, locale) : ''}
      rows={3}
      className="w-full resize-none rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none"
    />
  );
}
