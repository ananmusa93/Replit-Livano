'use client';

import { useState, useEffect, useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Pencil, MoreHorizontal, Copy, Trash2, Check, AlertTriangle } from 'lucide-react';
import type { Block, BlockDef } from '@/lib/blocks/types';
import { BlockThumb } from './block-thumb';

function status(block: Block, def: BlockDef): { warn: boolean; text: string } | null {
  if (!block.enabled) return null;
  const issues = def.validate ? def.validate(block.settings || {}) : [];
  return issues.length ? { warn: true, text: issues[0] } : { warn: false, text: 'Configured' };
}

const chip = 'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium';
const iconBtn =
  'grid h-7 w-7 place-items-center rounded-md text-ink-muted transition-colors hover:bg-sand-100 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay';

export function SortableBlockRow({
  block,
  def,
  summary,
  canDuplicate,
  onToggle,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  block: Block;
  def: BlockDef;
  summary: string;
  canDuplicate: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menu) return;
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [menu]);

  const st = status(block, def);
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : block.enabled ? 1 : 0.55,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} className="relative flex items-center gap-2.5 rounded-xl border border-sand-200 bg-white px-3 py-2.5">
      <button {...attributes} {...listeners} aria-label="Drag to reorder" className="cursor-grab touch-none text-ink-muted">
        <GripVertical size={16} />
      </button>
      <BlockThumb type={block.type} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-ink">{def.label}</span>
          {!block.enabled ? (
            <span className={`${chip} bg-sand-100 text-ink-muted`}>Hidden</span>
          ) : st && st.warn ? (
            <span className={`${chip} bg-amber-50 text-amber-700`} title={st.text}>
              <AlertTriangle size={11} /> Needs attention
            </span>
          ) : (
            <span className={`${chip} bg-emerald-50 text-emerald-700`}>
              <Check size={11} /> Configured
            </span>
          )}
        </div>
        <div className="truncate text-xs text-ink-muted">
          {def.family === 'reference' ? 'Dynamic · ' : ''}
          {summary}
        </div>
      </div>

      <button
        onClick={onToggle}
        aria-label={block.enabled ? 'Hide block' : 'Show block'}
        className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${block.enabled ? 'bg-clay' : 'bg-sand-300'}`}
      >
        <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all" style={{ left: block.enabled ? 18 : 2 }} />
      </button>

      <button onClick={onEdit} aria-label="Edit block" className={iconBtn}>
        <Pencil size={15} />
      </button>

      <div ref={menuRef} className="relative">
        <button onClick={() => setMenu((m) => !m)} aria-label="More actions" className={iconBtn}>
          <MoreHorizontal size={15} />
        </button>
        {menu && (
          <div className="absolute right-0 top-9 z-20 min-w-[140px] rounded-lg border border-sand-200 bg-white p-1 shadow-lg">
            {canDuplicate && (
              <button
                onClick={() => {
                  setMenu(false);
                  onDuplicate();
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] text-ink hover:bg-sand-100"
              >
                <Copy size={14} /> Duplicate
              </button>
            )}
            <button
              onClick={() => {
                setMenu(false);
                onDelete();
              }}
              className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] text-red-600 hover:bg-red-50"
            >
              <Trash2 size={14} /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
