'use client';

import { useState } from 'react';
import { ImagePlus, X, ArrowLeft, ArrowRight, Pencil } from 'lucide-react';
import { imageUrl } from '@/lib/storage';
import { cn } from '@/lib/utils';
import { MediaPicker } from './media-picker';
import type { MediaAsset } from '@/lib/supabase/types';

/**
 * Form-friendly wrappers around {@link MediaPicker}. Editors hold image fields as
 * plain storage-path strings (the value entities store); these components manage
 * the pick/replace/remove UX and hand back paths. Usage-registry reconciliation
 * happens server-side on save (syncEntityUsages) — these are pure UI.
 */

/** Single image field (e.g. a product cover `image_path`). */
export function MediaField({
  value,
  onChange,
  label,
  className,
}: {
  value: string;
  onChange: (path: string) => void;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className={className}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>}
      {value ? (
        <div className="group relative inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl(value)}
            alt=""
            className="h-36 w-36 rounded-xl border border-sand-300 object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex justify-center gap-1 rounded-b-xl bg-ink/55 p-1.5 opacity-0 transition-opacity group-hover:opacity-100">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-ink hover:bg-white"
            >
              <Pencil size={12} /> Change
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="flex items-center gap-1 rounded-md bg-white/90 px-2 py-1 text-xs font-medium text-red-600 hover:bg-white"
            >
              <X size={12} /> Remove
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-36 w-36 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-sand-300 text-ink-muted transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
        >
          <ImagePlus size={22} />
          <span className="text-xs font-medium">Choose image</span>
        </button>
      )}

      <MediaPicker
        open={open}
        onClose={() => setOpen(false)}
        onSelect={(assets) => assets[0] && onChange(assets[0].storagePath)}
      />
    </div>
  );
}

/** Multi-image gallery field (e.g. product gallery → product_images). Ordered. */
export function MediaGalleryField({
  value,
  onChange,
  label,
  className,
}: {
  value: string[];
  onChange: (paths: string[]) => void;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  const addAssets = (assets: MediaAsset[]) => {
    const incoming = assets.map((a) => a.storagePath);
    // Append, de-duped, preserving existing order.
    const next = [...value];
    for (const p of incoming) if (!next.includes(p)) next.push(p);
    onChange(next);
  };

  const removeAt = (i: number) => onChange(value.filter((_, idx) => idx !== i));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  return (
    <div className={className}>
      {label && <span className="mb-1.5 block text-sm font-medium text-ink">{label}</span>}
      <div className="flex flex-wrap gap-3">
        {value.map((path, i) => (
          <div key={`${path}-${i}`} className="group relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl(path)}
              alt=""
              className="h-28 w-28 rounded-lg border border-sand-300 object-cover"
            />
            <button
              type="button"
              onClick={() => removeAt(i)}
              className="absolute end-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-ink/70 text-white opacity-0 transition-opacity hover:bg-red-600 group-hover:opacity-100"
              aria-label="Remove image"
            >
              <X size={12} />
            </button>
            <div className="absolute inset-x-0 bottom-0 flex justify-between rounded-b-lg bg-ink/55 px-1 py-0.5 opacity-0 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                onClick={() => move(i, -1)}
                disabled={i === 0}
                className="rounded p-0.5 text-white disabled:opacity-30"
                aria-label="Move earlier"
              >
                <ArrowLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                disabled={i === value.length - 1}
                className="rounded p-0.5 text-white disabled:opacity-30"
                aria-label="Move later"
              >
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn(
            'flex h-28 w-28 flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-sand-300 text-ink-muted transition-colors hover:border-clay hover:text-clay focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay',
          )}
        >
          <ImagePlus size={20} />
          <span className="text-[11px] font-medium">Add</span>
        </button>
      </div>

      <MediaPicker open={open} onClose={() => setOpen(false)} onSelect={addAssets} multiple />
    </div>
  );
}
