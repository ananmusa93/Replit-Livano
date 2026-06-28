'use client';

import type { Block, BlockDef } from '@/lib/blocks/types';
import type { LocalizedText } from '@/lib/utils';
import { Section } from '@/components/admin/section';
import { TextField, NumberField, SelectField, BilingualInput } from '@/components/admin/form-field';
import { RelationMultiSelect, type RelationOption } from '@/components/admin/relation-multi-select';
import type { BlockType } from '@/lib/blocks/types';

/**
 * Per-block editor fields (Content / Settings / Visibility). Shared by both editing
 * surfaces — the drawer (simple blocks) and the full-page editor (Hero). The parent owns
 * the working settings; this patches immutably.
 *
 * Phase B: order, visibility (enabled + device) are honored live by the storefront; the
 * heading and curation settings persist and are wired into each block's render next.
 */

export interface BuilderOptions {
  collections: RelationOption[];
  categories: RelationOption[];
  products: RelationOption[];
}

const OPTION_KEY: Partial<Record<BlockType, keyof BuilderOptions>> = {
  'collection-showcase': 'collections',
  'category-grid': 'categories',
  'best-sellers': 'products',
};

const LT: LocalizedText = { he: '', en: '' };
const sel = (...vals: [string, string][]) => vals.map(([value, label]) => ({ value, label }));

export function BlockEditorFields({
  block,
  def,
  options,
  onChange,
}: {
  block: Block;
  def: BlockDef;
  options: BuilderOptions;
  onChange: (settings: Record<string, unknown>) => void;
}) {
  const s = (block.settings || {}) as Record<string, any>;
  const set = (patch: Record<string, unknown>) => onChange({ ...s, ...patch });
  const heading = (s.heading as LocalizedText) || LT;
  const isRef = def.family === 'reference';
  const optKey = OPTION_KEY[block.type];
  const opts = optKey ? options[optKey] : undefined;
  const schedule = (s.schedule as { from?: string; until?: string }) || {};

  return (
    <div className="space-y-5">
      <Section title="Content" description="Override the section heading. Leave blank to use the default copy.">
        <BilingualInput label="Heading override" value={heading} onChange={(v) => set({ heading: v })} />

        {isRef && (
          <>
            {/* Manual selection is only offered where a picker exists; other reference
                blocks (UGC, Instagram, testimonials, blog) stay automatic. */}
            {opts && (
              <>
                <SelectField
                  label="Source"
                  value={(s.source as string) || 'auto'}
                  onChange={(v) => set({ source: v })}
                  options={sel(['auto', 'Automatic'], ['manual', 'Manual selection'])}
                />
                {s.source === 'manual' && (
                  <RelationMultiSelect
                    label="Selected items"
                    options={opts}
                    selectedIds={Array.isArray(s.ids) ? (s.ids as string[]) : []}
                    onChange={(ids) => set({ ids })}
                    searchPlaceholder="Search…"
                    emptyHint="No items selected yet."
                  />
                )}
              </>
            )}
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Items to show"
                min={1}
                step={1}
                value={s.limit != null ? String(s.limit) : ''}
                onChange={(v) => set({ limit: v.trim() ? Math.max(1, parseInt(v, 10) || 1) : undefined })}
                placeholder="—"
              />
              <SelectField
                label="Layout"
                value={(s.layout as string) || 'grid'}
                onChange={(v) => set({ layout: v })}
                options={sel(['grid', 'Grid'], ['carousel', 'Carousel'])}
              />
            </div>
          </>
        )}
      </Section>

      <Section title="Settings" description="Design-system-safe presentation options — no custom CSS.">
        {block.type === 'hero' && (
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Height" value={(s.height as string) || 'standard'} onChange={(v) => set({ height: v })} options={sel(['compact', 'Compact'], ['standard', 'Standard'], ['full', 'Full screen'])} />
            <SelectField label="Overlay" value={(s.overlay as string) || 'light'} onChange={(v) => set({ overlay: v })} options={sel(['none', 'None'], ['light', 'Light'], ['medium', 'Medium'], ['strong', 'Strong'])} />
            <SelectField label="Animation" value={(s.animation as string) || 'fade'} onChange={(v) => set({ animation: v })} options={sel(['none', 'None'], ['fade', 'Fade'], ['slide', 'Slide'])} />
            <SelectField label="Padding" value={(s.padding as string) || 'standard'} onChange={(v) => set({ padding: v })} options={sel(['none', 'None'], ['standard', 'Standard'], ['large', 'Large'])} />
          </div>
        )}
        {block.type !== 'hero' && (
          <SelectField label="Padding" value={(s.padding as string) || 'standard'} onChange={(v) => set({ padding: v })} options={sel(['none', 'None'], ['standard', 'Standard'], ['large', 'Large'])} />
        )}
      </Section>

      <Section title="Visibility" description="Where and when this block appears.">
        <SelectField
          label="Show on"
          value={(s.deviceVisibility as string) || 'all'}
          onChange={(v) => set({ deviceVisibility: v })}
          options={sel(['all', 'All devices'], ['desktop', 'Desktop only'], ['mobile', 'Mobile only'])}
        />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Show from" type="date" dir="ltr" value={schedule.from || ''} onChange={(v) => set({ schedule: { ...schedule, from: v || undefined } })} />
          <TextField label="Show until" type="date" dir="ltr" value={schedule.until || ''} onChange={(v) => set({ schedule: { ...schedule, until: v || undefined } })} />
        </div>
      </Section>
    </div>
  );
}
