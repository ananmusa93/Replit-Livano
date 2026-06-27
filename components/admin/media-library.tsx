'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  Search,
  UploadCloud,
  Loader2,
  Trash2,
  Wand2,
  ImageOff,
  ChevronLeft,
  ChevronRight,
  Save,
} from 'lucide-react';
import { StoreImage } from '@/components/ui/store-image';
import { BilingualInput, BilingualTextarea } from './form-field';
import { compressImage } from '@/lib/media/image-compress';
import { cn, type LocalizedText } from '@/lib/utils';
import type { MediaAsset, MediaKind } from '@/lib/supabase/types';

/**
 * Standalone Media Library management page (Slice 4). Unlike the MediaPicker modal
 * (which selects assets for an editor), this is the home for managing the asset
 * library: browse / search / filter / bulk-upload / delete / optimize, plus the
 * detail panel that edits the bilingual alt / title / caption metadata (SEO + a11y)
 * the schema supports but no other surface exposes.
 *
 * Search / kind / page are URL-driven (the server page re-fetches); mutations call
 * router.refresh() to re-sync. Talks only to the /api/admin/media/* routes.
 */

const blank: LocalizedText = { he: '', en: '' };
const KIND_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All types' },
  { value: 'image', label: 'Images' },
  { value: 'video', label: 'Video' },
  { value: 'document', label: 'Documents' },
  { value: 'audio', label: 'Audio' },
  { value: 'other', label: 'Other' },
];

function toLT(v: LocalizedText | null | undefined): LocalizedText {
  return { he: v?.he ?? '', en: v?.en ?? '' };
}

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

function formatBytes(n: number | null): string {
  if (!n || n <= 0) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

const pagerCls =
  'inline-flex h-8 items-center gap-1 rounded-lg border border-sand-300 px-3 text-ink transition-colors hover:bg-sand-100';

export function MediaLibrary({
  assets,
  total,
  page,
  pageCount,
  q,
  kind,
}: {
  assets: MediaAsset[];
  total: number;
  page: number;
  pageCount: number;
  q: string;
  kind: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fileRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<MediaAsset[]>(assets);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [backfilling, setBackfilling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Detail-panel metadata draft + usage.
  const [alt, setAlt] = useState<LocalizedText>({ ...blank });
  const [title, setTitle] = useState<LocalizedText>({ ...blank });
  const [caption, setCaption] = useState<LocalizedText>({ ...blank });
  const [savingMeta, setSavingMeta] = useState(false);
  const [usage, setUsage] = useState<number | null>(null);

  // Re-sync from the server when the list changes (search / page / refresh).
  useEffect(() => {
    setItems(assets);
  }, [assets]);

  const selected = items.find((a) => a.id === selectedId) ?? null;

  // Reset the editable draft only when a DIFFERENT asset is selected — keyed on
  // selectedId (NOT `selected`) so a background server refresh can't wipe edits.
  useEffect(() => {
    const a = items.find((x) => x.id === selectedId);
    if (!a) return;
    setAlt(toLT(a.alt));
    setTitle(toLT(a.title));
    setCaption(toLT(a.caption));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Fetch "used in" on selection change AND when the selected row refreshes
  // (updatedAt changes after a metadata save or external update) so it stays honest.
  useEffect(() => {
    if (!selectedId) {
      setUsage(null);
      return;
    }
    setUsage(null);
    let cancelled = false;
    fetch(`/api/admin/media/usage?id=${selectedId}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((j) => {
        if (!cancelled) setUsage(typeof j.count === 'number' ? j.count : 0);
      })
      .catch(() => {
        if (!cancelled) setUsage(0);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, selected?.updatedAt]);

  const buildHref = (changes: Record<string, string | number | null>) => {
    const sp = new URLSearchParams(searchParams?.toString() ?? '');
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === '') sp.delete(k);
      else sp.set(k, String(v));
    }
    const qs = sp.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const handleUpload = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setUploading(true);
    setError(null);
    setNotice(null);
    setProgress({ done: 0, total: list.length });

    const uploaded: MediaAsset[] = [];
    const failed: string[] = [];
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      try {
        const { file: toUpload, width, height } = await compressImage(file);
        // Reuse the compressor's dims; only re-decode when it returned the original.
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
      const ids = new Set(uploaded.map((a) => a.id));
      setItems((prev) => [...uploaded, ...prev.filter((p) => !ids.has(p.id))]);
      setNotice(`${uploaded.length} file${uploaded.length === 1 ? '' : 's'} uploaded.`);
      router.refresh();
    }
    if (failed.length) {
      setError(`${failed.length} file${failed.length === 1 ? '' : 's'} failed to upload: ${failed.join(', ')}.`);
    }
    setUploading(false);
    setProgress(null);
    if (fileRef.current) fileRef.current.value = '';
  }, [router]);

  const handleDelete = useCallback(
    async (asset: MediaAsset) => {
      const label = asset.filename || 'this image';
      if (!window.confirm(`Move "${label}" to trash? Pages already using it keep working.`)) return;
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
        setItems((prev) => prev.filter((a) => a.id !== asset.id));
        if (selectedId === asset.id) setSelectedId(null);
        setNotice(
          json.usageCount > 0
            ? `Moved to trash. It was referenced in ${json.usageCount} place${json.usageCount === 1 ? '' : 's'}, which still display it.`
            : 'Moved to trash.',
        );
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Delete failed.');
      } finally {
        setDeletingId(null);
      }
    },
    [router, selectedId],
  );

  const runBackfill = useCallback(async () => {
    if (!window.confirm('Generate optimized renditions for the whole library? Already-optimized images are skipped.')) return;
    setBackfilling(true);
    setError(null);
    setNotice(null);
    let offset = 0;
    let scanned = 0;
    let processed = 0;
    let failed = 0;
    try {
      for (let i = 0; i < 2000; i++) {
        const res = await fetch(`/api/admin/media/renditions/backfill?offset=${offset}&limit=8`, { method: 'POST' });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error || 'Optimization failed.');
        scanned += json.scanned ?? 0;
        processed += json.processed ?? 0;
        failed += json.failed ?? 0;
        offset = json.nextOffset ?? offset;
        setNotice(`Optimizing… ${scanned} scanned, ${processed} generated${failed ? `, ${failed} failed` : ''}`);
        if (json.done) break;
      }
      setNotice(`Optimization complete — ${processed} image${processed === 1 ? '' : 's'} generated${failed ? `, ${failed} failed` : ''}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Optimization failed.');
    } finally {
      setBackfilling(false);
    }
  }, []);

  const saveMeta = useCallback(async () => {
    if (!selected) return;
    setSavingMeta(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/media/update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: selected.id, alt, title, caption }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.asset) throw new Error(json.error || 'Save failed.');
      setItems((prev) => prev.map((a) => (a.id === selected.id ? (json.asset as MediaAsset) : a)));
      setNotice('Details saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingMeta(false);
    }
  }, [selected, alt, title, caption]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <form method="get" className="flex min-w-[260px] flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search by filename…"
              className="w-full rounded-lg border border-sand-300 bg-white py-2 ps-9 pe-3 text-sm text-ink placeholder:text-ink-muted focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay"
            />
          </div>
          <select
            name="kind"
            defaultValue={kind}
            className="rounded-lg border border-sand-300 bg-white px-3 py-2 text-sm text-ink focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay"
          >
            {KIND_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            Filter
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 rounded-lg bg-clay px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
          >
            {uploading ? <Loader2 size={15} className="animate-spin" /> : <UploadCloud size={15} />}
            {uploading ? `Uploading${progress ? ` ${progress.done}/${progress.total}` : ''}…` : 'Upload'}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handleUpload(e.target.files)} />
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
      </div>

      {error && <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {notice && <div role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <div className="flex flex-col gap-4 lg:flex-row">
        {/* Grid */}
        <div className="min-w-0 flex-1">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-sand-200 bg-white py-20 text-center text-ink-muted">
              <ImageOff size={32} />
              <p className="text-sm">{q || kind ? 'No media matches your filters.' : 'No media yet. Upload your first image.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
              {items.map((asset) => {
                const isSel = selectedId === asset.id;
                const isDeleting = deletingId === asset.id;
                return (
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
                      onClick={() => setSelectedId(asset.id)}
                      disabled={isDeleting}
                      title={asset.filename ?? ''}
                      className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-clay"
                    >
                      <StoreImage path={asset.storagePath} alt={asset.filename ?? ''} fill context="thumb" className="object-cover" />
                    </button>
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

          {pageCount > 1 && (
            <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
              {page <= 1 ? (
                <span aria-disabled className={cn(pagerCls, 'opacity-40')}>
                  <ChevronLeft size={15} /> Prev
                </span>
              ) : (
                <Link href={buildHref({ page: page - 1 })} scroll={false} aria-label="Previous page" className={pagerCls}>
                  <ChevronLeft size={15} /> Prev
                </Link>
              )}
              <span className="text-ink-muted">Page {page} of {pageCount}</span>
              {page >= pageCount ? (
                <span aria-disabled className={cn(pagerCls, 'opacity-40')}>
                  Next <ChevronRight size={15} />
                </span>
              ) : (
                <Link href={buildHref({ page: page + 1 })} scroll={false} aria-label="Next page" className={pagerCls}>
                  Next <ChevronRight size={15} />
                </Link>
              )}
            </nav>
          )}
        </div>

        {/* Detail panel */}
        {selected && (
          <aside className="shrink-0 space-y-4 rounded-2xl border border-sand-200 bg-white p-4 lg:w-80">
            <div className="relative aspect-video overflow-hidden rounded-lg border border-sand-200 bg-sand-100">
              <StoreImage path={selected.storagePath} alt={selected.filename ?? ''} fill context="card" className="object-contain" />
            </div>

            <div className="space-y-1 text-xs text-ink-muted">
              <p className="truncate font-medium text-ink" dir="ltr" title={selected.filename ?? ''}>{selected.filename || '(no filename)'}</p>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                <dt>Dimensions</dt>
                <dd className="text-end text-ink">{selected.width && selected.height ? `${selected.width}×${selected.height}` : '—'}</dd>
                <dt>Size</dt>
                <dd className="text-end text-ink">{formatBytes(selected.sizeBytes)}</dd>
                <dt>Format</dt>
                <dd className="text-end text-ink">{selected.mimeType?.replace('image/', '') ?? '—'}</dd>
                <dt>Uploaded</dt>
                <dd className="text-end text-ink">{formatDate(selected.createdAt)}</dd>
                <dt>Used in</dt>
                <dd className="text-end text-ink">{usage === null ? '…' : `${usage} place${usage === 1 ? '' : 's'}`}</dd>
              </dl>
            </div>

            <div className="space-y-3 border-t border-sand-100 pt-3">
              <BilingualInput label="Alt text (SEO / accessibility)" value={alt} onChange={setAlt} placeholder="Describe the image" />
              <BilingualInput label="Title" value={title} onChange={setTitle} placeholder="Admin/display title" />
              <BilingualTextarea label="Caption" value={caption} onChange={setCaption} rows={2} />
              <button
                type="button"
                onClick={saveMeta}
                disabled={savingMeta}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2"
              >
                {savingMeta ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                Save details
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
