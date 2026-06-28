'use client';

import { useState } from 'react';
import { ChevronUp, ChevronDown, Trash2, Plus, GripVertical } from 'lucide-react';
import { pick } from '@/lib/utils';
import {
  PRODUCT_INFO_TABS,
  getInfoTabDef,
  isDimensionsKind,
  newInfoTab,
  type ProductInfoTab,
} from '@/lib/config/product-info-tabs';
import { TextField, Toggle, BilingualInput, BilingualTextarea, inputCls, labelCls } from './form-field';
import { BilingualListField } from './repeatable-list';
import { MediaField } from './media-field';

/**
 * Shared per-tab editor for the Product Information Engine — reused by the product
 * editor's Information tab AND the Template editor. A reorderable list of tabs;
 * each tab is its OWN editor (title / body / bullets / image), with a built-in
 * diagram toggle for the dimensions kind. Add a tab by picking a kind from the
 * registry. Controlled (value/onChange).
 */

const iconBtn =
  'rounded-md border border-sand-300 p-1.5 text-ink-muted transition-colors hover:bg-sand-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay';

export function InfoTabsEditor({
  value,
  onChange,
}: {
  value: ProductInfoTab[];
  onChange: (tabs: ProductInfoTab[]) => void;
}) {
  const [addKey, setAddKey] = useState(PRODUCT_INFO_TABS[0].key);

  const setAt = (i: number, v: ProductInfoTab) => onChange(value.map((x, idx) => (idx === i ? v : x)));
  const removeAt = (i: number) => onChange(value.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = value.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const add = () => onChange([...value, newInfoTab(addKey)]);

  return (
    <div className="space-y-3">
      {value.length === 0 && (
        <p className="rounded-lg border border-dashed border-sand-300 bg-sand-50/40 px-4 py-3 text-sm text-ink-muted">
          No information tabs yet. Add one below, or apply a template.
        </p>
      )}

      {value.map((tab, i) => {
        const def = getInfoTabDef(tab.key);
        const kindLabel = def ? pick(def.label, 'en') : tab.key;
        return (
          <div key={i} className="rounded-lg border border-sand-200 bg-sand-50/40 p-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <GripVertical size={13} /> {kindLabel}
                {!tab.enabled && <span className="rounded-full bg-sand-200 px-2 py-0.5 text-[10px] normal-case text-ink-muted">hidden</span>}
              </span>
              <div className="flex items-center gap-1">
                <button type="button" className={iconBtn} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
                  <ChevronUp size={14} />
                </button>
                <button type="button" className={iconBtn} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down">
                  <ChevronDown size={14} />
                </button>
                <button
                  type="button"
                  className="rounded-md border border-sand-300 p-1.5 text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                  onClick={() => removeAt(i)}
                  aria-label="Remove tab"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <Toggle
                label="Visible on the product page"
                checked={tab.enabled}
                onChange={(on) => setAt(i, { ...tab, enabled: on })}
              />
              <BilingualInput label="Tab title" value={tab.title} onChange={(v) => setAt(i, { ...tab, title: v })} />
              <BilingualTextarea
                label="Content"
                value={tab.body}
                onChange={(v) => setAt(i, { ...tab, body: v })}
                rows={4}
                placeholder="Bilingual text. Line breaks are preserved."
              />
              <BilingualListField
                label="Bullet points (optional)"
                items={tab.bullets}
                onChange={(items) => setAt(i, { ...tab, bullets: items })}
                addLabel="Add bullet"
                multiline={false}
                placeholder="A short selling point"
              />
              <MediaField
                label="Image (optional)"
                value={tab.image}
                onChange={(p) => setAt(i, { ...tab, image: p })}
              />
              {isDimensionsKind(tab.key) && (
                <Toggle
                  label="Show the built-in dimensions diagram"
                  description="Used when no image is attached above."
                  checked={tab.showDimensions}
                  onChange={(on) => setAt(i, { ...tab, showDimensions: on })}
                />
              )}
            </div>
          </div>
        );
      })}

      <div className="flex items-end gap-2">
        <label className="block">
          <span className={labelCls}>Add a tab</span>
          <select value={addKey} onChange={(e) => setAddKey(e.target.value)} className={inputCls}>
            {PRODUCT_INFO_TABS.map((t) => (
              <option key={t.key} value={t.key}>
                {pick(t.label, 'en')}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={add}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
        >
          <Plus size={15} /> Add tab
        </button>
      </div>
    </div>
  );
}
