'use server';

import { submitReview, type SubmitReviewInput } from '@/lib/server/reviews';

/**
 * Public storefront action: submit a product review (pending moderation).
 * Validation + service-role insert happen in submitReview.
 */

export type SubmitReviewResult = { ok: true } | { ok: false; error: string };

export async function submitReviewAction(input: SubmitReviewInput): Promise<SubmitReviewResult> {
  try {
    await submitReview(input);
    return { ok: true };
  } catch (err) {
    console.error('[submitReviewAction] failed:', err);
    return { ok: false, error: err instanceof Error ? err.message : 'Could not submit the review.' };
  }
}
