'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { X, UploadCloud, Search, Check, Loader2, ImageOff } from 'lucide-react';
import { imageUrl } from '@/lib/storage';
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
  const [error, setError] = useState<string | null>(null);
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
      setUploading(true);
      setError(null);
      const uploaded: MediaAsset[] = [];
      try {
        for (const file of Array.from(files)) {
          const size = await readImageSize(file);
          const fd = new FormData();
          fd.append('file', file);
          if (size) {
            fd.append('width', String(size.width));
            fd.append('height', String(size.height));
          }
          const res = await fetch('/api/admin/media/upload', { method: 'POST', body: fd });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json.error || `Upload failed for ${file.name}.`);
          if (json.asset) uploaded.push(json.asset);
        }
        // Show newest first; auto-select the freshly uploaded ones.
        setAssets((prev) => [...uploaded, ...prev]);
        if (uploaded.length) {
          setSelected((prev) => {
            if (multiple) {
              const next = { ...prev };
              uploaded.forEach((a) => (next[a.id] = a));
              return next;
            }
            return { [uploaded[0].id]: uploaded[0] };
          });
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed.');
      } finally {
        setUploading(false);
        if (fileRef.current) fileRef.current.value = '';
      }
    },
    [multiple],
  );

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
            {uploading ? 'Uploading…' : 'Upload'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple={multiple}
            className="hidden"
            onChange={(e) => handleUpload(e.target.files)}
          />
        </div>

        {/* Grid */}
        <div className="min-h-[240px] flex-1 overflow-y-auto p-5">
          {error && (
            <div role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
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
                return (
                  <button
                    type="button"
                    key={asset.id}
                    onClick={() => toggle(asset)}
                    title={asset.filename ?? ''}
                    className={cn(
                      'group relative aspect-square overflow-hidden rounded-lg border-2 bg-sand-100 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay',
                      isSel ? 'border-clay ring-2 ring-clay/30' : 'border-transparent hover:border-sand-300',
                    )}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={imageUrl(asset.storagePath)}
                      alt={asset.filename ?? ''}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    {isSel && (
                      <span className="absolute end-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full bg-clay text-white">
                        <Check size={12} />
                      </span>
                    )}
                  </button>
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
