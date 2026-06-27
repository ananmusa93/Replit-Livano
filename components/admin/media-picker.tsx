'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { X, UploadCloud, Search, Check, Loader2, ImageOff, Trash2, Wand2 } from 'lucide-react';
import { StoreImage } from '@/components/ui/store-image';
import { compressImage } from '@/lib/media/image-compress';
import { cn } from '@/lib/utils';
import type { MediaAsset } from '@/lib/supabase/types';

/**
 * The reusable Media Library picker — a modal that browses, searches and uploads
 * into the `media` bucket and returns the chosen asset(s). It NEVER touches the
 * service role directly; it talks only to the /api/admin/media/* routes.
 *
 * Selecting returns the asset(s); the consuming editor stores `storagePath` and
 * the usage registry is reconciled on the entity SAVE (server-side
 * syncEntityUsages), per the 0006 "CMS owns media_usages" contract — so a pick
 * that's later cancelled never leaves an orphan usage row.
 */

/** Read an image file's natural dimensions (best-effort) for richer registry metadata. */
function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/')) return resolve(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve(null);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export function MediaPicker({
  open,
  onClose,
  onSelect,
  multiple = false,
  title = 'Media Library',
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (assets: MediaAsset[]) => void;
  multiple?: boolean;
  title?: string;
}) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  /** Bulk-upload progress: how many of the batch are done. */
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [backfilling, setBackfilling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<Record<string, MediaAsset>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/media/list?q=${encodeURIComponent(query)}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Failed to load media.');
      const json = await res.json();
      setAssets(json.assets ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load media.');
      setAssets([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Reset + load on open.
  useEffect(() => {
    if (!open) return;
    setSelected({});
    setQ('');
    setError(null);
    setNotice(null);
    load('');
  }, [open, load]);

  // Debounced search.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => load(q), 250);
    return () => clearTimeout(t);
  }, [q, open, load]);

  // Esc to close.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleUpload = useCallback(
    async (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const list = Array.from(files);
      setUploading(true);
      setError(null);
      setNotice(null);
      setProgress({ done: 0, total: list.length });

      // Upload each file independently: ONE failure must not discard the others.
      // Successes are collected and flushed even if a later file fails, so every
      // file that registered in the DB shows up in the grid.
      const uploaded: MediaAsset[] = [];
      const failed: string[] = [];
      for (let i = 0; i < list.length; i++) {
        const file = list[i];
        try {
          // Compress/resize to a web master BEFORE upload (smaller bytes + lighter
          // rendition source). Falls back to the original file if it can't help.
          const { file: toUpload, width, height } = await compressImage(file);
          let w = width;
          let h = height;
          if (w == null || h == null) {
            const size = await readImageSize(toUpload);
            if (size) {
              w = size.width;
              h = size.height;
            }
          }
          const fd = new FormData();
          fd.append('file', toUpload);
          if (w != null && h != null) {
            fd.append('width', String(w));
            fd.append('height', String(h));
          }
          const res = await fetch('/api/admin/media/upload', { method: 'POST', body: fd });
          const json = await res.json().catch(() => ({}));
          if (!res.ok || !json.asset) throw new Error(json.error || `Upload failed for ${file.name}.`);
          uploaded.push(json.asset);
        } catch (err) {
          failed.push(file.name);
          console.error('[media] upload failed', file.name, err);
        }
        setProgress({ done: i + 1, total: list.length });
      }

      if (uploaded.length) {
        // Prepend newest first. The id filter is purely defensive — every upload
        // gets a fresh DB row id, so a collision with `prev` can't actually happen.
        const ids = new Set(uploaded.map((a) => a.id));
        setAssets((prev) => [...uploaded, ...prev.filter((p) => !ids.has(p.id))]);
        setSelected((prev) => {
          if (multiple) {
            const next = { ...prev };
            uploaded.forEach((a) => (next[a.id] = a));
            return next;
          }
          // Single-select fields take the FIRST uploaded file, matching the
          // newest-first grid order (uploaded[0] renders top-left).
          const first = uploaded[0];
          return { [first.id]: first };
        });
        setNotice(
          `${uploaded.length} file${uploaded.length === 1 ? '' : 's'} uploaded to the library.`,
        );
      }
      if (failed.length) {
        setError(
          `${failed.length} file${failed.length === 1 ? '' : 's'} failed to upload: ${failed.join(', ')}.`,
        );
      }

      setUploading(false);
      setProgress(null);
      if (fileRef.current) fileRef.current.value = '';
    },
    [multiple],
  );

  const handleDelete = useCallback(async (asset: MediaAsset) => {
    const label = asset.filename || 'this image';
    if (
      !window.confirm(
        `Move "${label}" to trash? It is removed from the library; pages already using it keep working.`,
      )
    ) {
      return;
    }
    setDeletingId(asset.id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/media/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: asset.id }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || 'Delete failed.');
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      setSelected((prev) => {
        if (!prev[asset.id]) return prev;
        const next = { ...prev };
        delete next[asset.id];
        return next;
      });
      setNotice(
        json.usageCount > 0
          ? `Moved to trash. It was referenced in ${json.usageCount} place${json.usageCount === 1 ? '' : 's'}, which still display the image.`
          : 'Moved to trash.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  }, []);

  // Generate optimized renditions for the WHOLE library (one paginated page per
  // request; loop until done). Idempotent — already-optimized images are skipped.
  const runBackfill = useCallback(async () => {
    if (
      !window.confirm(
        'Generate optimized image renditions for the entire media library? Safe to run anytime (already-optimized images are skipped).',
      )
    ) {
      return;
    }
    setBackfilling(true);
    setError(null);
    setNotice(null);
    let offset = 0;
    let scanned = 0;
    let processed = 0;
    let failed = 0;
    try {
      // Hard iteration cap as a runaway guard (each page advances offset).
      for (let i = 0; i < 2000; i++) {
        const res = await fetch(`/api/admin/media/renditions/backfill?offset=${offset}&limit=8`, {
          method: 'POST',
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Optimization failed.');
        scanned += json.scanned ?? 0;
        processed += json.processed ?? 0;
        failed += json.failed ?? 0;
        offset = json.nextOffset ?? offset;
        setNotice(`Optimizing… ${scanned} scanned, ${processed} generated${failed ? `, ${failed} failed` : ''}`);
        if (json.done) break;
      }
      setNotice(
        `Optimization complete — ${processed} image${processed === 1 ? '' : 's'} generated${failed ? `, ${failed} failed` : ''}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Optimization failed.');
    } finally {
      setBackfilling(false);
    }
  }, []);

  const toggle = (asset: MediaAsset) => {
    setSelected((prev) => {
      if (multiple) {
        const next = { ...prev };
        if (next[asset.id]) delete next[asset.id];
        else next[asset.id] = asset;
        return next;
      }
      return prev[asset.id] ? {} : { [asset.id]: asset };
    });
  };

  const confirm = () => {
    const chosen = Object.values(selected);
    if (chosen.length === 0) return;
    onSelect(chosen);
    onClose();
  };

  if (!open) return null;
  const selectedCount = Object.keys(selected).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-sand-200 px-5 py-3">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-sand-200 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-sand-200 px-5 py-3">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by filename…"
              className="w-full rounded-lg border border-sand-300 bg-white py-2 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay"
            />
          </div>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded-lg bg-clay px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {uploading ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
            {uploading
              ? `Uploading${progress ? ` ${progress.done}/${progress.total}` : ''}…`
              : 'Upload'}
          </button>
          {/* Bulk upload is ALWAYS allowed (you can add many files to the library);
              the `multiple` prop only limits how many can be PICKED to insert. */}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
          {/* Library maintenance: generate optimized renditions for existing images. */}
          <button
            type="button"
            onClick={runBackfill}
            disabled={backfilling || uploading}
            title="Generate optimized renditions for the whole library"
            className="flex items-center gap-2 rounded-lg border border-sand-300 px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            {backfilling ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
            {backfilling ? 'Optimizing…' : 'Optimize'}
          </button>
        </div>

        {/* Grid */}
        <div className="min-h-[240px] flex-1 overflow-y-auto p-5">
          {error && (
            <div role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {notice && (
            <div role="status" className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {notice}
            </div>
          )}
          {loading ? (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="aspect-square animate-pulse rounded-lg bg-sand-200" />
              ))}
            </div>
          ) : assets.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16 text-center text-ink-muted">
              <ImageOff size={32} />
              <p className="text-sm">No media yet. Upload your first image.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {assets.map((asset) => {
                const isSel = !!selected[asset.id];
                const isDeleting = deletingId === asset.id;
                return (
                  // A <div> wrapper (not a button) so the delete control isn't a
                  // button nested inside a button (invalid HTML).
                  <div
                    key={asset.id}
                    className={cn(
                      'group relative aspect-square overflow-hidden rounded-lg border-2 bg-sand-100 transition-all',
                      isSel ? 'border-clay ring-2 ring-clay/30' : 'border-transparent hover:border-sand-300',
                      isDeleting && 'opacity-50',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggle(asset)}
                      disabled={isDeleting}
                      title={asset.filename ?? ''}
                      className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay"
                    >
                      <StoreImage
                        path={asset.storagePath}
                        alt={asset.filename ?? ''}
                        fill
                        context="thumb"
                        className="object-cover"
                      />
                    </button>
                    {isSel && (
                      <span className="pointer-events-none absolute end-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-clay text-white">
                        <Check size={12} />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(asset)}
                      disabled={isDeleting}
                      title="Move to trash"
                      aria-label={`Delete ${asset.filename ?? 'image'}`}
                      className="absolute start-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-ink/60 text-white opacity-0 transition-opacity hover:bg-red-600 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white group-hover:opacity-100 disabled:opacity-50"
                    >
                      {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-sand-200 px-5 py-3">
          <span className="text-xs text-ink-muted">
            {selectedCount > 0 ? `${selectedCount} selected` : multiple ? 'Select one or more' : 'Select an image'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-sand-300 px-4 py-2 text-sm text-ink transition-colors hover:bg-sand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={selectedCount === 0}
              className="rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
            >
              {multiple ? `Insert${selectedCount ? ` (${selectedCount})` : ''}` : 'Select'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
