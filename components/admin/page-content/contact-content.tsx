'use client';

import type { ContactData } from '@/lib/data/pages';
import type { LocalizedText } from '@/lib/utils';
import { Section } from '../section';
import { BilingualInput } from '../form-field';
import { RepeatableList, BilingualListField } from '../repeatable-list';
import type { ContentEditorProps } from './types';

const LT: LocalizedText = { he: '', en: '' };
type Hours = ContactData['hours'][number];

export function ContactContent({ content, onChange }: ContentEditorProps) {
  const subjects = (content.subjects as LocalizedText[]) ?? [];
  const hours = (content.hours as Hours[]) ?? [];

  return (
    <div className="space-y-5">
      <Section title="Form subjects" description="The options in the contact form's subject dropdown.">
        <BilingualListField
          items={subjects}
          onChange={(s) => onChange({ ...content, subjects: s })}
          addLabel="Add subject"
          multiline={false}
        />
      </Section>

      <Section title="Business hours" description="Each row is a day label and its hours (both bilingual).">
        <RepeatableList<Hours>
          items={hours}
          onChange={(h) => onChange({ ...content, hours: h })}
          newItem={() => ({ day: { ...LT }, time: { ...LT } })}
          addLabel="Add row"
          itemLabel={(i) => hours[i]?.day?.en || `Row ${i + 1}`}
          renderItem={(row, set) => (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <BilingualInput label="Day" value={row.day} onChange={(v) => set({ ...row, day: v })} />
              <BilingualInput label="Hours" value={row.time} onChange={(v) => set({ ...row, time: v })} />
            </div>
          )}
        />
      </Section>

      <p className="rounded-lg bg-sand-100 px-4 py-3 text-sm text-ink-muted">
        Phone, email, WhatsApp and location shown on the contact page come from the global site settings, not this editor.
      </p>
    </div>
  );
}
