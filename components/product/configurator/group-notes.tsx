'use client';

import type { NotesGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { GroupHeading } from './group-heading';

export function GroupNotes({
  group,
  value,
  onChange,
  locale,
  step,
}: {
  group: NotesGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  step: number;
}) {
  const text = value.kind === 'notes' ? value.text : '';

  return (
    <div>
      <GroupHeading step={step} title={pick(group.title, locale)} complete={!!text.trim()} />
      <textarea
        value={text}
        onChange={(e) => onChange({ kind: 'notes', text: e.target.value })}
        placeholder={group.placeholder ? pick(group.placeholder, locale) : ''}
        rows={3}
        className="w-full resize-none rounded-xl border border-sand-300 bg-white px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none"
      />
    </div>
  );
}
