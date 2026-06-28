'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Plus, ChevronDown, ArrowLeft, X, AlertTriangle } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { restrictToVerticalAxis, restrictToParentElement } from '@dnd-kit/modifiers';
import type { Block, BlockType } from '@/lib/blocks/types';
import { getBlockDef } from '@/lib/blocks/registry';
import { PublishControls } from '@/components/admin/publish-controls';
import { saveBuilderAction, type BuilderTarget } from '@/app/admin/(protected)/website/builder-actions';
import type { PageStatus } from '@/lib/server/admin/pages';
import { SortableBlockRow } from './sortable-block-row';
import { AddBlockPalette } from './add-block-palette';
import { BlockEditorFields, type BuilderOptions } from './block-editor';
import { PageHealth } from './page-health';

function newId(): string {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  } catch {
    /* fall through */
  }
  return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function fmtUpdated(iso?: string): string | undefined {
  if (!iso) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return undefined;
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
}

function summaryOf(b: Block): string {
  const def = getBlockDef(b.type);
  const s = (b.settings || {}) as Record<string, any>;
  if (def?.family === 'reference') {
    if (s.source === 'manual') return `${Array.isArray(s.ids) ? s.ids.length : 0} selected`;
    return s.limit ? `Top ${s.limit}` : 'Automatic';
  }
  return def?.description ?? '';
}

export function VisualBuilder({
  initialBlocks,
  updatedAt,
  options,
  target = { kind: 'home' },
  pageTitle = 'Homepage',
  showStatus = false,
  initialStatus = 'published',
  previewHref = '/',
}: {
  initialBlocks: Block[];
  updatedAt: string;
  options: BuilderOptions;
  /** Which page this builder edits (home singleton or a landing row). */
  target?: BuilderTarget;
  pageTitle?: string;
  /** Landing pages have a draft/published lifecycle; the home is always live. */
  showStatus?: boolean;
  initialStatus?: PageStatus;
  previewHref?: string;
}) {
  const router = useRouter();
  const [blocks, setBlocks] = useState<Block[]>(initialBlocks);
  const [status, setStatus] = useState<PageStatus>(initialStatus);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, startSave] = useTransition();

  // Warn before losing unsaved edits (editor-scoped — only while dirty).
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const editing = editingId ? blocks.find((b) => b.id === editingId) ?? null : null;
  const editingDef = editing ? getBlockDef(editing.type) : null;
  const present = new Set<BlockType>(blocks.map((b) => b.type));

  const mark = () => setDirty(true);
  const patchBlock = (id: string, fn: (b: Block) => Block) => {
    setBlocks((bs) => bs.map((b) => (b.id === id ? fn(b) : b)));
    mark();
  };

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setBlocks((bs) => {
      const from = bs.findIndex((b) => b.id === active.id);
      const to = bs.findIndex((b) => b.id === over.id);
      return from < 0 || to < 0 ? bs : arrayMove(bs, from, to);
    });
    mark();
  };

  const addBlock = (type: BlockType, settings?: Record<string, unknown>) => {
    const def = getBlockDef(type);
    setBlocks((bs) => [...bs, { id: newId(), type, enabled: true, settings: { ...(def?.defaultSettings || {}), ...(settings || {}) } }]);
    setPaletteOpen(false);
    mark();
  };
  const duplicate = (id: string) =>
    setBlocks((bs) => {
      const i = bs.findIndex((b) => b.id === id);
      if (i < 0) return bs;
      if (getBlockDef(bs[i].type)?.singleton) return bs; // singletons can't be duplicated
      const copy: Block = { ...bs[i], id: newId(), settings: { ...bs[i].settings } };
      const next = bs.slice();
      next.splice(i + 1, 0, copy);
      mark();
      return next;
    });
  const remove = (id: string) => {
    const def = getBlockDef(blocks.find((b) => b.id === id)?.type ?? ('' as BlockType));
    if (!window.confirm(`Delete this ${def?.label ?? 'block'}?`)) return;
    setBlocks((bs) => bs.filter((b) => b.id !== id));
    if (editingId === id) setEditingId(null);
    mark();
  };

  const save = () => {
    startSave(async () => {
      const r = await saveBuilderAction(target, { blocks, status: showStatus ? status : 'published' });
      if (r.ok) {
        setDirty(false);
        toast.success(`${pageTitle} saved`);
        router.refresh();
      } else toast.error(r.error);
    });
  };

  /* Full-page editor (complex blocks like Hero) */
  if (editing && editingDef && editingDef.editor === 'page') {
    const st = editingDef.validate ? editingDef.validate(editing.settings || {}) : [];
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => setEditingId(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100">
            <ArrowLeft size={15} /> Back to builder
          </button>
          <h1 className="text-lg font-semibold text-ink">{editingDef.label}</h1>
          {st.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
              <AlertTriangle size={11} /> {st[0]}
            </span>
          )}
        </div>
        <div className="rounded-xl border border-sand-200 bg-white p-5">
          <BlockEditorFields block={editing} def={editingDef} options={options} onChange={(settings) => patchBlock(editing.id, (b) => ({ ...b, settings }))} />
          <div className="mt-4 flex items-center gap-2 border-t border-sand-100 pt-3 text-xs text-ink-muted">
            <span>Version history — coming soon (v1 · v2 · restore)</span>
          </div>
        </div>
        <button onClick={() => setEditingId(null)} className="inline-flex items-center gap-1.5 rounded-lg border border-clay px-4 py-2 text-sm font-semibold text-clay transition-colors hover:bg-clay/5">
          Done
        </button>
      </div>
    );
  }

  /* Builder view */
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wide text-ink-muted">Visual Builder · Pages</div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink">{pageTitle}</h1>
            <button
              onClick={() => toast('Page versions (Summer · Winter · Ramadan) — coming soon')}
              className="inline-flex items-center gap-1 rounded-full border border-sand-300 px-2.5 py-1 text-xs text-ink-muted hover:bg-sand-100"
            >
              Default <ChevronDown size={13} />
            </button>
          </div>
        </div>
        <button
          onClick={() => {
            setEditingId(null);
            setPaletteOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark"
        >
          <Plus size={15} /> Add block
        </button>
      </div>

      <div className="relative flex flex-col gap-4 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd} modifiers={[restrictToVerticalAxis, restrictToParentElement]}>
            <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-2">
                {blocks.map((b) => {
                  const def = getBlockDef(b.type);
                  if (!def) return null;
                  return (
                    <SortableBlockRow
                      key={b.id}
                      block={b}
                      def={def}
                      summary={summaryOf(b)}
                      canDuplicate={!def.singleton}
                      onToggle={() => patchBlock(b.id, (x) => ({ ...x, enabled: !x.enabled }))}
                      onEdit={() => setEditingId(b.id)}
                      onDuplicate={() => duplicate(b.id)}
                      onDelete={() => remove(b.id)}
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        </div>

        <aside className="flex w-full flex-col gap-3 md:w-[220px] md:flex-shrink-0">
          <PageHealth blocks={blocks} />
          <PublishControls
            status={showStatus ? status : undefined}
            onStatusChange={
              showStatus
                ? (s) => {
                    setStatus(s as PageStatus);
                    mark();
                  }
                : undefined
            }
            statuses={['draft', 'published', 'archived']}
            onSave={save}
            saving={saving}
            saveLabel={dirty ? 'Save changes' : 'Saved'}
            previewHref={previewHref}
            updatedAt={fmtUpdated(updatedAt)}
          />
        </aside>

        {editing && editingDef && editingDef.editor === 'drawer' && (
          <>
            <div className="fixed inset-0 z-40 bg-ink/40" onClick={() => setEditingId(null)} aria-hidden="true" />
            <div className="fixed bottom-0 right-0 top-0 z-50 flex w-[360px] max-w-full flex-col overflow-auto border-l border-sand-200 bg-white p-4">
              <div className="mb-2 flex items-center justify-between border-b border-sand-100 pb-2.5">
                <span className="text-[15px] font-semibold text-ink">{editingDef.label}</span>
                <button onClick={() => setEditingId(null)} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-lg text-ink-muted hover:bg-sand-100">
                  <X size={16} />
                </button>
              </div>
              <BlockEditorFields block={editing} def={editingDef} options={options} onChange={(settings) => patchBlock(editing.id, (b) => ({ ...b, settings }))} />
              <button onClick={() => setEditingId(null)} className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-clay px-4 py-2 text-sm font-semibold text-clay transition-colors hover:bg-clay/5">
                Done
              </button>
            </div>
          </>
        )}
      </div>

      {paletteOpen && <AddBlockPalette present={present} onAdd={addBlock} onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}
