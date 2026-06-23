'use client';

import { Minus, Plus } from 'lucide-react';
import type { SofaPiecesGroup, SelectionValue } from '@/lib/configurator/types';
import type { Locale } from '@/lib/i18n/routing';
import { formatPrice, pick } from '@/lib/utils';
import { GroupHeading } from './group-heading';

type PiecesState = Extract<SelectionValue, { kind: 'sofa-pieces' }>['pieces'];

export function GroupSofaPieces({
  group,
  value,
  onChange,
  locale,
  step,
}: {
  group: SofaPiecesGroup;
  value: SelectionValue;
  onChange: (v: SelectionValue) => void;
  locale: Locale;
  step: number;
}) {
  const pieces: PiecesState = value.kind === 'sofa-pieces' ? value.pieces : {};
  const anySelected = Object.values(pieces).some((p) => p.qty > 0);

  const update = (next: PiecesState) => onChange({ kind: 'sofa-pieces', pieces: next });

  const setQty = (id: string, qty: number) => {
    const piece = group.pieces.find((p) => p.id === id)!;
    const next = { ...pieces };
    if (qty <= 0) {
      delete next[id];
    } else {
      next[id] = {
        ...next[id],
        qty,
        custom: next[id]?.custom,
        orientation: next[id]?.orientation ?? (piece.needsOrientation ? 'left' : undefined),
      };
    }
    update(next);
  };

  const toggleCustom = (id: string) => {
    const piece = group.pieces.find((p) => p.id === id)!;
    const cur = pieces[id];
    if (!cur) return;
    const next = { ...pieces };
    next[id] = {
      ...cur,
      custom: cur.custom ? undefined : { ...piece.dims },
    };
    update(next);
  };

  const setDim = (id: string, key: 'length' | 'depth' | 'height', raw: number) => {
    const cur = pieces[id];
    if (!cur?.custom) return;
    const next = { ...pieces };
    next[id] = { ...cur, custom: { ...cur.custom, [key]: raw } };
    update(next);
  };

  const setOrientation = (id: string, o: 'left' | 'right') => {
    const cur = pieces[id];
    if (!cur) return;
    update({ ...pieces, [id]: { ...cur, orientation: o } });
  };

  const dimError = (id: string, key: 'length' | 'depth' | 'height'): string | null => {
    const piece = group.pieces.find((p) => p.id === id);
    const cur = pieces[id];
    if (!piece?.customDims || !cur?.custom) return null;
    const [min, max] = piece.customDims[key];
    const val = cur.custom[key];
    if (val < min || val > max) {
      return locale === 'he' ? `טווח מותר: ${min}–${max}` : `Allowed: ${min}–${max}`;
    }
    return null;
  };

  const dimLabels = {
    length: locale === 'he' ? 'אורך' : 'Length',
    depth: locale === 'he' ? 'עומק' : 'Depth',
    height: locale === 'he' ? 'גובה' : 'Height',
  };

  return (
    <div>
      <GroupHeading step={step} title={pick(group.title, locale)} required={group.required} complete={anySelected} />
      <div className="space-y-3">
        {group.pieces.map((piece) => {
          const entry = pieces[piece.id];
          const qty = entry?.qty ?? 0;
          const expanded = qty > 0;
          return (
            <div
              key={piece.id}
              className={`rounded-xl border transition-colors ${expanded ? 'border-clay bg-clay/5' : 'border-sand-200'}`}
            >
              {/* Row */}
              <div className="flex items-center gap-3 p-3">
                <img src={piece.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-ink">{pick(piece.name, locale)}</p>
                  <p className="text-xs text-ink-muted">
                    {piece.dims.length}×{piece.dims.depth}×{piece.dims.height} · {formatPrice(piece.price, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-1 rounded-full border border-sand-300 bg-white p-0.5">
                  <button onClick={() => setQty(piece.id, qty - 1)} disabled={qty === 0} className="grid h-7 w-7 place-items-center rounded-full text-ink disabled:opacity-30 hover:bg-sand-100">
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{qty}</span>
                  <button onClick={() => setQty(piece.id, qty + 1)} className="grid h-7 w-7 place-items-center rounded-full text-ink hover:bg-sand-100">
                    <Plus size={14} />
                  </button>
                </div>
              </div>

              {/* Expanded detail */}
              {expanded && (
                <div className="space-y-3 border-t border-clay/20 p-3">
                  <img src={piece.image} alt="" className="h-40 w-full rounded-lg object-cover" />

                  {/* Orientation */}
                  {piece.needsOrientation && (
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-ink">
                        {locale === 'he' ? 'כיוון' : 'Orientation'} <span className="text-clay">*</span>
                      </p>
                      <div className="flex gap-2">
                        {(['left', 'right'] as const).map((o) => (
                          <button
                            key={o}
                            onClick={() => setOrientation(piece.id, o)}
                            className={`flex-1 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                              entry?.orientation === o ? 'border-clay bg-clay text-white' : 'border-sand-300 text-ink hover:border-clay'
                            }`}
                          >
                            {o === 'left' ? (locale === 'he' ? 'פונה שמאלה' : 'Left facing') : locale === 'he' ? 'פונה ימינה' : 'Right facing'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Custom dimensions */}
                  {piece.customDims && (
                    <div>
                      <label className="flex items-center gap-2 text-xs font-medium text-ink cursor-pointer">
                        <input type="checkbox" checked={!!entry?.custom} onChange={() => toggleCustom(piece.id)} className="h-4 w-4 accent-clay" />
                        {locale === 'he' ? 'התאמת מידות' : 'Customize dimensions'}
                      </label>
                      {entry?.custom && (
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {(['length', 'depth', 'height'] as const).map((key) => {
                            const err = dimError(piece.id, key);
                            return (
                              <div key={key}>
                                <span className="mb-1 block text-[10px] text-ink-muted">{dimLabels[key]} (ס״מ)</span>
                                <input
                                  type="number"
                                  value={entry.custom![key]}
                                  onChange={(e) => setDim(piece.id, key, Number(e.target.value))}
                                  className={`w-full rounded-lg border px-2 py-1.5 text-sm focus:outline-none ${
                                    err ? 'border-red-400 focus:border-red-500' : 'border-sand-300 focus:border-clay'
                                  }`}
                                />
                                {err && <span className="mt-0.5 block text-[10px] text-red-500">{err}</span>}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
