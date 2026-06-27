'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { pick, type LocalizedText } from '@/lib/utils';

/**
 * Reusable searchable multi-select (search + checkbox list + live count) — the one
 * relationship picker used across the Admin Kit. The Product Editor uses it for BOTH
 * Categories and Collections (the source of truth for those links). Pure UI: the
 * parent owns the selected ids and persists them on save.
 */

export type RelationOption = { id: string; name: LocalizedText; meta?: string };

export function RelationMultiSelect({
  label,
  description,
  options,
  selectedIds,
  onChange,
  searchPlaceholder = 'Search…',
  emptyHint = 'Nothing to choose yet.',
}: {
  label: string;
  description?: string;
  options: RelationOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  searchPlaceholder?: string;
  emptyHint?: string;
}) {
  const [q, setQ] = useState('');
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return options;
    return options.filter((o) => `${o.name.en} ${o.name.he} ${o.meta ?? ''}`.toLowerCase().includes(needle));
  }, [q, options]);

  const toggle = (id: string) =>
    onChange(selected.has(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="shrink-0 rounded-full bg-sand-100 px-2 py-0.5 text-xs font-medium text-ink-muted">
          {selectedIds.length} selected
        </span>
      </div>
      {description && <p className="mb-2 text-xs text-ink-muted">{description}</p>}

      {options.length === 0 ? (
        <p className="rounded-lg border border-dashed border-sand-300 px-3 py-4 text-sm text-ink-muted">{emptyHint}</p>
      ) : (
        <>
          <div className="relative mb-2">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-lg border border-sand-300 bg-white py-2 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay"
            />
          </div>
          <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-sand-200 p-1.5">
            {filtered.length === 0 ? (
              <p className="px-2 py-3 text-sm text-ink-muted">No matches.</p>
            ) : (
              filtered.map((o) => (
                <label
                  key={o.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink transition-colors hover:bg-sand-100"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(o.id)}
                    onChange={() => toggle(o.id)}
                    className="h-4 w-4 rounded border-sand-300 text-clay focus:ring-clay"
                  />
                  <span className="flex-1 truncate">{pick(o.name, 'en') || pick(o.name, 'he') || '(untitled)'}</span>
                  {o.meta && (
                    <span className="rounded bg-sand-100 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-ink-muted">
                      {o.meta}
                    </span>
                  )}
                </label>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
