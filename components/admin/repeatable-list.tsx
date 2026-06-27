'use client';

import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import type { LocalizedText } from '@/lib/utils';
import { labelCls } from './form-field';
import { BilingualInput, BilingualTextarea } from './bilingual-input';

/**
 * Generic repeatable-list field — the reusable primitive for every array-of-objects
 * the CMS edits (FAQ categories → items, legal sections, About feature cards, CTA
 * buttons, contact hours, …). The heterogeneity lives in the `renderItem` render-prop;
 * add / remove / reorder are handled once here. Built to be composed (a renderItem can
 * itself nest another RepeatableList). The Homepage editor reuses this too.
 *
 * Items are controlled by the parent (no internal item state) — pass `items` + `onChange`.
 */

const iconBtn =
  'rounded-md border border-sand-300 p-1.5 text-ink-muted transition-colors hover:bg-sand-100 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay';

export function RepeatableList<T>({
  items,
  onChange,
  newItem,
  renderItem,
  addLabel = 'Add',
  itemLabel,
  reorderable = true,
  min = 0,
  emptyText = 'Nothing yet.',
}: {
  items: T[];
  onChange: (items: T[]) => void;
  /** Factory for a blank item when the user clicks add. */
  newItem: () => T;
  /** Render one row's fields. `set` replaces that row's value. */
  renderItem: (item: T, set: (v: T) => void, index: number) => React.ReactNode;
  addLabel?: string;
  /** Per-row caption (defaults to "#n"). */
  itemLabel?: (index: number) => string;
  reorderable?: boolean;
  /** Don't allow removing below this many rows. */
  min?: number;
  emptyText?: string;
}) {
  const setAt = (i: number, v: T) => onChange(items.map((x, idx) => (idx === i ? v : x)));
  const removeAt = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.length === 0 && <p className="text-sm text-ink-muted">{emptyText}</p>}

      {items.map((item, i) => (
        <div key={i} className="rounded-lg border border-sand-200 bg-sand-50/40 p-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              {itemLabel ? itemLabel(i) : `#${i + 1}`}
            </span>
            <div className="flex items-center gap-1">
              {reorderable && (
                <>
                  <button
                    type="button"
                    className={iconBtn}
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label="Move up"
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    onClick={() => move(i, 1)}
                    disabled={i === items.length - 1}
                    aria-label="Move down"
                  >
                    <ChevronDown size={14} />
                  </button>
                </>
              )}
              <button
                type="button"
                className="rounded-md border border-sand-300 p-1.5 text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                onClick={() => removeAt(i)}
                disabled={items.length <= min}
                aria-label="Remove"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          {renderItem(item, (v) => setAt(i, v), i)}
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...items, newItem()])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
      >
        <Plus size={15} /> {addLabel}
      </button>
    </div>
  );
}

const blank: LocalizedText = { he: '', en: '' };

/**
 * Repeatable list of bilingual strings (paragraphs / bullets / form subjects).
 * `multiline` picks BilingualTextarea (paragraphs) vs BilingualInput (short lines).
 */
export function BilingualListField({
  label,
  items,
  onChange,
  addLabel = 'Add',
  placeholder,
  multiline = true,
  rows = 2,
  itemLabel,
}: {
  label?: string;
  items: LocalizedText[];
  onChange: (items: LocalizedText[]) => void;
  addLabel?: string;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
  itemLabel?: (index: number) => string;
}) {
  return (
    <div>
      {label && <span className={labelCls}>{label}</span>}
      <RepeatableList<LocalizedText>
        items={items}
        onChange={onChange}
        newItem={() => ({ ...blank })}
        addLabel={addLabel}
        itemLabel={itemLabel}
        renderItem={(item, set) =>
          multiline ? (
            <BilingualTextarea value={item} onChange={set} rows={rows} placeholder={placeholder} />
          ) : (
            <BilingualInput value={item} onChange={set} placeholder={placeholder} />
          )
        }
      />
    </div>
  );
}
