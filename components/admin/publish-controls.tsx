'use client';

import Link from 'next/link';
import { Loader2, Save, Trash2, ExternalLink } from 'lucide-react';
import { SelectField } from './form-field';

/**
 * Reusable publishing rail (phase1.md "Publishing Workflow"): status control +
 * Save / Preview / Delete, shared by every entity editor so the publish UX is
 * identical everywhere. The parent owns state + the save/delete handlers; this is
 * the consistent control surface around them.
 *
 * `statuses` is data-driven — pass only what the entity supports today (Products
 * are draft/published until migration 0009 adds 'archived'). 'scheduled' is in
 * the label map for when scheduled publishing ships (deferred per v1 scope).
 */

export type PublishStatus = 'draft' | 'published' | 'archived' | 'scheduled';

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
  scheduled: 'Scheduled',
};

export function PublishControls({
  status,
  onStatusChange,
  statuses = ['draft', 'published'],
  title = 'Publishing',
  onSave,
  saving = false,
  saveLabel = 'Save',
  onDelete,
  deleting = false,
  canDelete = false,
  deleteLabel = 'Delete',
  previewHref,
  updatedAt,
}: {
  /** Lifecycle status. Omit (with onStatusChange) for entities without one (categories/collections). */
  status?: string;
  onStatusChange?: (status: string) => void;
  statuses?: string[];
  /** Card heading (defaults to "Publishing"). */
  title?: string;
  onSave: () => void;
  saving?: boolean;
  saveLabel?: string;
  onDelete?: () => void;
  deleting?: boolean;
  canDelete?: boolean;
  deleteLabel?: string;
  /** Opens the storefront preview in a new tab when provided. */
  previewHref?: string;
  /** Pre-formatted "last updated" string (the editor formats the date). */
  updatedAt?: string;
}) {
  const busy = saving || deleting;

  return (
    <div className="space-y-4 rounded-2xl border border-sand-200 bg-white p-5">
      <h2 className="text-base font-semibold text-ink">{title}</h2>

      {status !== undefined && onStatusChange && (
        <SelectField
          label="Status"
          value={status}
          onChange={onStatusChange}
          options={statuses.map((s) => ({ value: s, label: STATUS_LABELS[s] ?? s }))}
        />
      )}

      {updatedAt && <p className="text-xs text-ink-muted">Last updated {updatedAt}</p>}

      <div className="flex flex-col gap-2 border-t border-sand-100 pt-4">
        <button
          type="button"
          onClick={onSave}
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-50"
        >
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          {saveLabel}
        </button>

        {previewHref && (
          <Link
            href={previewHref}
            target="_blank"
            rel="noopener noreferrer"
            prefetch={false}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            <ExternalLink size={15} /> Preview
          </Link>
        )}

        {canDelete && onDelete && (
          <button
            type="button"
            onClick={onDelete}
            disabled={busy}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 disabled:opacity-50"
          >
            {deleting ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
            {deleteLabel}
          </button>
        )}
      </div>
    </div>
  );
}
