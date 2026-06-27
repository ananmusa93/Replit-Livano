'use client';

import type { FaqCategory, FaqItem } from '@/lib/data/pages';
import type { LocalizedText } from '@/lib/utils';
import { Section } from '../section';
import { TextField, BilingualInput, BilingualTextarea, labelCls } from '../form-field';
import { RepeatableList } from '../repeatable-list';
import type { ContentEditorProps } from './types';

const LT: LocalizedText = { he: '', en: '' };

export function FaqContent({ content, onChange }: ContentEditorProps) {
  const categories = (content.categories as FaqCategory[]) ?? [];
  const setCategories = (c: FaqCategory[]) => onChange({ ...content, categories: c });

  return (
    <Section title="FAQ categories" description="Each category has an id (the filter-chip key) and a list of Q&A items.">
      <RepeatableList<FaqCategory>
        items={categories}
        onChange={setCategories}
        newItem={() => ({ id: '', name: { ...LT }, items: [] })}
        addLabel="Add category"
        itemLabel={(i) => categories[i]?.name?.en || `Category ${i + 1}`}
        renderItem={(cat, set) => (
          <div className="space-y-3">
            <TextField
              label="Category id"
              dir="ltr"
              value={cat.id}
              onChange={(v) => set({ ...cat, id: v })}
              placeholder="orders"
              hint="Lowercase key used as the filter chip id."
            />
            <BilingualInput label="Name" value={cat.name} onChange={(v) => set({ ...cat, name: v })} />
            <div>
              <span className={labelCls}>Questions</span>
              <RepeatableList<FaqItem>
                items={cat.items ?? []}
                onChange={(items) => set({ ...cat, items })}
                newItem={() => ({ q: { ...LT }, a: { ...LT } })}
                addLabel="Add question"
                itemLabel={(i) => cat.items?.[i]?.q?.en || `Q${i + 1}`}
                renderItem={(item, setItem) => (
                  <div className="space-y-2">
                    <BilingualInput label="Question" value={item.q} onChange={(v) => setItem({ ...item, q: v })} />
                    <BilingualTextarea label="Answer" value={item.a} onChange={(v) => setItem({ ...item, a: v })} rows={3} />
                  </div>
                )}
              />
            </div>
          </div>
        )}
      />
    </Section>
  );
}
