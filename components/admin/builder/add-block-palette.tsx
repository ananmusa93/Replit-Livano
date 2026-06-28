'use client';

import { useState } from 'react';
import { X, ArrowLeft, ChevronRight, RefreshCw, Square } from 'lucide-react';
import { BLOCK_DEFS } from '@/lib/blocks/registry';
import type { BlockType } from '@/lib/blocks/types';

/**
 * Add-block palette (overlay). Step 1: choose a block type (a singleton that's already on
 * the page is disabled). Step 2: if the type has templates (Hero), pick one — its preset
 * settings seed the new block. Future block types appear here automatically once registered.
 */

export function AddBlockPalette({
  present,
  onAdd,
  onClose,
}: {
  present: Set<BlockType>;
  onAdd: (type: BlockType, settings?: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const [templatesFor, setTemplatesFor] = useState<BlockType | null>(null);
  const def = templatesFor ? BLOCK_DEFS.find((d) => d.type === templatesFor) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />
      <div className="relative max-h-full w-[470px] max-w-full overflow-auto rounded-xl border border-sand-200 bg-white p-4 shadow-lg">
        {!def ? (
          <>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-ink">Add a block</h2>
              <button onClick={onClose} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-lg text-ink-muted hover:bg-sand-100">
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {BLOCK_DEFS.map((d) => {
                const disabled = !!(d.singleton && present.has(d.type));
                const note = d.singleton && present.has(d.type) ? 'Already added' : d.presets ? 'Choose a template' : d.description;
                return (
                  <button
                    key={d.type}
                    disabled={disabled}
                    onClick={() => (d.presets ? setTemplatesFor(d.type) : onAdd(d.type))}
                    className="flex items-center gap-2.5 rounded-lg border border-sand-200 p-2.5 text-left transition-colors hover:border-clay disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-sand-100 text-ink-muted">
                      {d.family === 'reference' ? <RefreshCw size={14} /> : <Square size={14} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-ink">{d.label}</span>
                      <span className="block truncate text-[11px] text-ink-muted">{note}</span>
                    </span>
                    {d.presets && <ChevronRight size={15} className="text-ink-muted" />}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <div className="mb-3 flex items-center gap-2">
              <button onClick={() => setTemplatesFor(null)} aria-label="Back" className="grid h-7 w-7 place-items-center rounded-lg text-ink-muted hover:bg-sand-100">
                <ArrowLeft size={16} />
              </button>
              <h2 className="text-[15px] font-semibold text-ink">Choose a {def.label} template</h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {def.presets!.map((p) => (
                <button
                  key={p.key}
                  onClick={() => onAdd(def.type, p.settings)}
                  className="rounded-lg border border-sand-200 p-3 text-left transition-colors hover:border-clay"
                >
                  <span className="mb-1.5 block h-9 rounded-md bg-sand-100" />
                  <span className="text-[13px] font-medium text-ink">{p.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
