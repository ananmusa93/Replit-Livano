'use client';

import type { FeatureCard, CtaData } from '@/lib/data/pages';
import type { LocalizedText } from '@/lib/utils';
import { TextField, SelectField, BilingualInput, BilingualTextarea, labelCls } from '../form-field';
import { RepeatableList } from '../repeatable-list';
import { FEATURE_ICON_KEYS } from '@/components/pages/feature-grid';

/**
 * Content sub-fields shared by more than one page editor:
 *  - FeatureCardsField → About (values + why-choose)
 *  - CtaField          → About (cta) + legal pages (support)
 * Both compose the generic RepeatableList primitive.
 */

const LT: LocalizedText = { he: '', en: '' };
const ICON_OPTIONS = FEATURE_ICON_KEYS.map((k) => ({ value: k, label: k }));
type CtaButton = CtaData['buttons'][number];

export function FeatureCardsField({
  cards,
  onChange,
}: {
  cards: FeatureCard[];
  onChange: (cards: FeatureCard[]) => void;
}) {
  return (
    <RepeatableList<FeatureCard>
      items={cards}
      onChange={onChange}
      newItem={() => ({ icon: 'sparkles', title: { ...LT }, text: { ...LT } })}
      addLabel="Add card"
      itemLabel={(i) => cards[i]?.title?.en || `Card ${i + 1}`}
      renderItem={(card, set) => (
        <div className="space-y-2">
          <SelectField label="Icon" value={card.icon} onChange={(v) => set({ ...card, icon: v })} options={ICON_OPTIONS} />
          <BilingualInput label="Title" value={card.title} onChange={(v) => set({ ...card, title: v })} />
          <BilingualTextarea label="Text" value={card.text} onChange={(v) => set({ ...card, text: v })} rows={2} />
        </div>
      )}
    />
  );
}

export function CtaField({ value, onChange }: { value: CtaData; onChange: (v: CtaData) => void }) {
  const buttons = value.buttons ?? [];
  return (
    <div className="space-y-3">
      <BilingualInput label="Heading" value={value.heading} onChange={(v) => onChange({ ...value, heading: v })} />
      <BilingualTextarea label="Text" value={value.text ?? LT} onChange={(v) => onChange({ ...value, text: v })} rows={2} />
      <div>
        <span className={labelCls}>Buttons</span>
        <RepeatableList<CtaButton>
          items={buttons}
          onChange={(b) => onChange({ ...value, buttons: b })}
          newItem={() => ({ label: { ...LT }, href: '', variant: 'primary' })}
          addLabel="Add button"
          itemLabel={(i) => buttons[i]?.label?.en || `Button ${i + 1}`}
          renderItem={(btn, set) => (
            <div className="space-y-2">
              <BilingualInput label="Label" value={btn.label} onChange={(v) => set({ ...btn, label: v })} />
              <TextField label="Link (href)" dir="ltr" value={btn.href} onChange={(v) => set({ ...btn, href: v })} placeholder="/shop" />
              <SelectField
                label="Style"
                value={btn.variant ?? 'primary'}
                onChange={(v) => set({ ...btn, variant: v as 'primary' | 'outline' })}
                options={[
                  { value: 'primary', label: 'Primary' },
                  { value: 'outline', label: 'Outline' },
                ]}
              />
            </div>
          )}
        />
      </div>
    </div>
  );
}
