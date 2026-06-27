'use client';

import { useState } from 'react';
import type { ContentSection, CtaData } from '@/lib/data/pages';
import type { LocalizedText } from '@/lib/utils';
import { Section } from '../section';
import { TextField, BilingualInput, Toggle } from '../form-field';
import { RepeatableList, BilingualListField } from '../repeatable-list';
import { CtaField } from './fields';
import type { ContentEditorProps } from './types';

const LT: LocalizedText = { he: '', en: '' };
const emptyCta: CtaData = { heading: { ...LT }, text: { ...LT }, buttons: [] };

export function LegalContent({ content, onChange }: ContentEditorProps) {
  const sections = (content.sections as ContentSection[]) ?? [];
  const updated = typeof content.updated === 'string' ? (content.updated as string) : '';
  const support = content.support as CtaData | undefined;
  const [hasSupport, setHasSupport] = useState(!!support);

  const patch = (k: string, v: unknown) => onChange({ ...content, [k]: v });

  const toggleSupport = (on: boolean) => {
    setHasSupport(on);
    if (on) {
      patch('support', support ?? emptyCta);
    } else {
      const next = { ...content };
      delete next.support;
      onChange(next);
    }
  };

  return (
    <div className="space-y-5">
      <Section title="Sections" description="Each section has an optional heading, paragraphs and/or a bullet list.">
        <RepeatableList<ContentSection>
          items={sections}
          onChange={(s) => patch('sections', s)}
          newItem={() => ({ heading: { ...LT }, body: [], bullets: [] })}
          addLabel="Add section"
          itemLabel={(i) => sections[i]?.heading?.en || `Section ${i + 1}`}
          renderItem={(sec, set) => (
            <div className="space-y-3">
              <BilingualInput label="Heading" value={sec.heading ?? LT} onChange={(v) => set({ ...sec, heading: v })} />
              <BilingualListField
                label="Paragraphs"
                items={sec.body ?? []}
                onChange={(b) => set({ ...sec, body: b })}
                addLabel="Add paragraph"
              />
              <BilingualListField
                label="Bullets"
                items={sec.bullets ?? []}
                onChange={(b) => set({ ...sec, bullets: b })}
                addLabel="Add bullet"
                multiline={false}
              />
            </div>
          )}
        />
      </Section>

      <Section title="Last updated" description="Optional date shown as “Last updated” (used for Terms / Privacy).">
        <TextField
          label="Updated date"
          type="date"
          dir="ltr"
          value={updated}
          onChange={(v) => patch('updated', v || undefined)}
        />
      </Section>

      <Section title="Support call-to-action" description="Optional help block shown at the bottom of the page.">
        <Toggle label="Show a support CTA" checked={hasSupport} onChange={toggleSupport} />
        {hasSupport && (
          <div className="mt-3">
            <CtaField value={support ?? emptyCta} onChange={(v) => patch('support', v)} />
          </div>
        )}
      </Section>
    </div>
  );
}
