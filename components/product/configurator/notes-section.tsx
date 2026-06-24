import { Pencil } from 'lucide-react';
import type { NotesGroup, NotesSelection } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { pick } from '@/lib/utils';
import { SectionCard } from './primitives';

export function NotesSection({
  group,
  value,
  onChange,
  locale,
}: {
  group: NotesGroup;
  value: NotesSelection;
  onChange: (v: NotesSelection) => void;
  locale: Locale;
}) {
  return (
    <SectionCard>
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
        <Pencil className="h-4 w-4" /> {pick(group.title, locale)}
      </div>
      <textarea
        rows={2}
        value={value.text}
        onChange={(e) => onChange({ kind: 'notes', text: e.target.value })}
        onInput={(e) => {
          const el = e.currentTarget;
          el.style.height = 'auto';
          el.style.height = `${el.scrollHeight}px`;
        }}
        placeholder={pick(group.placeholder, locale)}
        className="w-full resize-none overflow-hidden rounded-xl border border-sand-300 bg-white px-4 py-3 text-sm text-ink transition-colors placeholder:text-ink-muted hover:border-sand-400 focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay"
      />
    </SectionCard>
  );
}
