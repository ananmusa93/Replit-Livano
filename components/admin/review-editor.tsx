'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'sonner';
import { ArrowLeft, Star, Plus, Trash2, Check, Ban, Clock } from 'lucide-react';
import { pick, cn, type LocalizedText } from '@/lib/utils';
import { Section } from './section';
import { TextField, BilingualTextarea, inputCls, labelCls } from './form-field';
import { MediaGalleryField } from './media-field';
import { setReviewStatusAction, updateReviewAction, deleteReviewAction } from '@/app/admin/(protected)/catalog/reviews/actions';
import type { AdminReviewRow } from '@/lib/server/admin/reviews';

/**
 * Admin review editor — edit the customer's review (author / city / rating / text)
 * + attach media (pictures via the Media Library, video by URL) + moderate
 * (approve / reject / pending). Nothing is public until status = approved.
 */

const LIST = '/admin/catalog/reviews';

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-emerald-50 text-emerald-700',
  rejected: 'bg-red-50 text-red-700',
};

export function ReviewEditor({ review }: { review: AdminReviewRow }) {
  const router = useRouter();
  const [saving, startSave] = useTransition();
  const [moderating, startModerate] = useTransition();
  const [deleting, startDelete] = useTransition();

  const [author, setAuthor] = useState(review.author);
  const [city, setCity] = useState(review.city);
  const [rating, setRating] = useState(review.rating || 5);
  const [text, setText] = useState<LocalizedText>(review.text);
  const [images, setImages] = useState<string[]>(review.media.filter((m) => m.type === 'image').map((m) => m.url));
  const [videos, setVideos] = useState<string[]>(review.media.filter((m) => m.type === 'video').map((m) => m.url));
  const [status, setStatus] = useState(review.status);

  const buildMedia = () => [
    ...images.map((url) => ({ type: 'image' as const, url })),
    ...videos.map((u) => u.trim()).filter(Boolean).map((url) => ({ type: 'video' as const, url })),
  ];

  const onSave = () => {
    startSave(async () => {
      const res = await updateReviewAction(review.id, { author, city, rating, text, media: buildMedia() });
      if (res.ok) {
        toast.success('Review saved.');
        router.refresh();
      } else toast.error(res.error);
    });
  };

  const moderate = (next: string, label: string) =>
    startModerate(async () => {
      const res = await setReviewStatusAction(review.id, next);
      if (res.ok) {
        setStatus(next);
        toast.success(label);
        router.refresh();
      } else toast.error(res.error);
    });

  const onDelete = () => {
    if (!window.confirm('Delete this review? This cannot be undone.')) return;
    startDelete(async () => {
      const res = await deleteReviewAction(review.id);
      if (res.ok) {
        toast.success('Review deleted.');
        router.push(LIST);
      } else toast.error(res.error);
    });
  };

  const busy = saving || moderating || deleting;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href={LIST}
            className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
          >
            <ArrowLeft size={15} /> Reviews
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-ink">Review by {review.author || '—'}</h1>
            <Link href={`/admin/catalog/products/${review.productId}`} className="text-xs text-ink-muted hover:text-clay">
              {pick(review.productName, 'en') || pick(review.productName, 'he') || 'product'}
            </Link>
          </div>
        </div>
        <span className={cn('inline-flex rounded-full px-3 py-1 text-sm font-medium capitalize', STATUS_BADGE[status] ?? 'bg-sand-100 text-ink-muted')}>
          {status}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <Section title="Review" description="Edit the customer's review. The email is private and not shown publicly.">
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Author" value={author} onChange={setAuthor} />
              <TextField label="City" value={city} onChange={setCity} />
            </div>
            {review.email && (
              <p className="text-xs text-ink-muted" dir="ltr">
                Email: {review.email}
              </p>
            )}
            {/* Rating */}
            <div>
              <span className={labelCls}>Rating</span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    aria-label={`${n} stars`}
                    className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                  >
                    <Star className={`h-6 w-6 transition-colors ${n <= rating ? 'fill-clay text-clay' : 'fill-sand-300 text-sand-300'}`} />
                  </button>
                ))}
              </div>
            </div>
            <BilingualTextarea label="Review text" value={text} onChange={setText} rows={4} />
          </Section>

          <Section title="Media" description="Pictures (from the Media Library) and video (by URL — a hosted/CDN link or a storage path).">
            <MediaGalleryField label="Pictures" value={images} onChange={setImages} />
            <div>
              <span className={labelCls}>Videos (URL)</span>
              <div className="space-y-2">
                {videos.map((v, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      value={v}
                      dir="ltr"
                      onChange={(e) => setVideos((prev) => prev.map((x, idx) => (idx === i ? e.target.value : x)))}
                      placeholder="https://… .mp4"
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() => setVideos((prev) => prev.filter((_, idx) => idx !== i))}
                      className="shrink-0 rounded-md border border-sand-300 p-2 text-ink-muted transition-colors hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove video"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setVideos((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sand-300 px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay"
                >
                  <Plus size={15} /> Add video URL
                </button>
              </div>
            </div>
          </Section>
        </div>

        {/* Aside: moderation + save */}
        <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <div className="space-y-3 rounded-2xl border border-sand-200 bg-white p-5">
            <h2 className="text-base font-semibold text-ink">Moderation</h2>
            <p className="text-xs text-ink-muted">Only approved reviews appear on the product page.</p>
            <div className="grid gap-2">
              <button
                type="button"
                onClick={() => moderate('approved', 'Approved.')}
                disabled={busy || status === 'approved'}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-50"
              >
                <Check size={15} /> Approve
              </button>
              <button
                type="button"
                onClick={() => moderate('rejected', 'Rejected.')}
                disabled={busy || status === 'rejected'}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sand-300 px-4 py-2 text-sm font-semibold text-ink transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
              >
                <Ban size={15} /> Reject
              </button>
              {status !== 'pending' && (
                <button
                  type="button"
                  onClick={() => moderate('pending', 'Moved to pending.')}
                  disabled={busy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-sand-100 disabled:opacity-50"
                >
                  <Clock size={15} /> Move to pending
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2 rounded-2xl border border-sand-200 bg-white p-5">
            <button
              type="button"
              onClick={onSave}
              disabled={busy}
              className="w-full rounded-lg bg-clay px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-clay-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-clay focus-visible:ring-offset-2 disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            <button
              type="button"
              onClick={onDelete}
              disabled={busy}
              className="w-full rounded-lg border border-sand-300 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              Delete review
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
