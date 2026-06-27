'use client';

import type { BlogCategory } from '@/lib/data/pages';
import type { LocalizedText } from '@/lib/utils';
import { Section } from '../section';
import { TextField, BilingualInput, BilingualTextarea } from '../form-field';
import { RepeatableList } from '../repeatable-list';
import type { ContentEditorProps } from './types';

const LT: LocalizedText = { he: '', en: '' };
type Newsletter = { heading: LocalizedText; text: LocalizedText };
const emptyNewsletter: Newsletter = { heading: { ...LT }, text: { ...LT } };

export function BlogMetaContent({ content, onChange }: ContentEditorProps) {
  const categories = (content.categories as BlogCategory[]) ?? [];
  const newsletter = (content.newsletter as Newsletter) ?? emptyNewsletter;

  return (
    <div className="space-y-5">
      <Section title="Filter categories" description="The category chips on the /blog index (id is the filter key).">
        <RepeatableList<BlogCategory>
          items={categories}
          onChange={(c) => onChange({ ...content, categories: c })}
          newItem={() => ({ id: '', name: { ...LT } })}
          addLabel="Add category"
          itemLabel={(i) => categories[i]?.name?.en || `Category ${i + 1}`}
          renderItem={(cat, set) => (
            <div className="space-y-2">
              <TextField
                label="Category id"
                dir="ltr"
                value={cat.id}
                onChange={(v) => set({ ...cat, id: v })}
                placeholder="interior-design"
              />
              <BilingualInput label="Name" value={cat.name} onChange={(v) => set({ ...cat, name: v })} />
            </div>
          )}
        />
      </Section>

      <Section title="Newsletter block" description="The subscribe block heading and text.">
        <BilingualInput
          label="Heading"
          value={newsletter.heading}
          onChange={(v) => onChange({ ...content, newsletter: { ...newsletter, heading: v } })}
        />
        <BilingualTextarea
          label="Text"
          value={newsletter.text}
          onChange={(v) => onChange({ ...content, newsletter: { ...newsletter, text: v } })}
          rows={2}
        />
      </Section>
    </div>
  );
}
