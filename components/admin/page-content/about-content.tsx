'use client';

import type { AboutData, FeatureCard } from '@/lib/data/pages';
import type { LocalizedText } from '@/lib/utils';
import { Section } from '../section';
import { MediaField } from '../media-field';
import { BilingualInput } from '../form-field';
import { BilingualListField } from '../repeatable-list';
import { FeatureCardsField, CtaField } from './fields';
import type { ContentEditorProps } from './types';

const LT: LocalizedText = { he: '', en: '' };
type Story = AboutData['story'];
type Group = { heading: LocalizedText; cards: FeatureCard[] };

const emptyStory: Story = { heading: { ...LT }, body: [], image: '' };
const emptyGroup: Group = { heading: { ...LT }, cards: [] };
const emptyCta: AboutData['cta'] = { heading: { ...LT }, text: { ...LT }, buttons: [] };

export function AboutContent({ content, onChange }: ContentEditorProps) {
  const story = (content.story as Story) ?? emptyStory;
  const values = (content.values as Group) ?? emptyGroup;
  const whyChoose = (content.whyChoose as Group) ?? emptyGroup;
  const cta = (content.cta as AboutData['cta']) ?? emptyCta;
  const patch = (k: string, v: unknown) => onChange({ ...content, [k]: v });

  return (
    <div className="space-y-5">
      <Section title="Story" description="The “who we are” narrative.">
        <BilingualInput label="Heading" value={story.heading} onChange={(v) => patch('story', { ...story, heading: v })} />
        <BilingualListField
          label="Paragraphs"
          items={story.body ?? []}
          onChange={(b) => patch('story', { ...story, body: b })}
          addLabel="Add paragraph"
        />
        <MediaField label="Story image" value={story.image ?? ''} onChange={(p) => patch('story', { ...story, image: p })} />
      </Section>

      <Section title="Values" description="Four-up value cards.">
        <BilingualInput label="Heading" value={values.heading} onChange={(v) => patch('values', { ...values, heading: v })} />
        <FeatureCardsField cards={values.cards ?? []} onChange={(c) => patch('values', { ...values, cards: c })} />
      </Section>

      <Section title="Why choose us" description="Four-up reasons.">
        <BilingualInput label="Heading" value={whyChoose.heading} onChange={(v) => patch('whyChoose', { ...whyChoose, heading: v })} />
        <FeatureCardsField cards={whyChoose.cards ?? []} onChange={(c) => patch('whyChoose', { ...whyChoose, cards: c })} />
      </Section>

      <Section title="Call to action" description="The closing CTA band.">
        <CtaField value={cta} onChange={(v) => patch('cta', v)} />
      </Section>
    </div>
  );
}
