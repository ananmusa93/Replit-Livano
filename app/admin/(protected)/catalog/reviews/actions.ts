'use server';

import {
  setReviewStatus,
  updateReview,
  deleteReview,
  type ReviewStatus,
  type UpdateReviewInput,
} from '@/lib/server/admin/reviews';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for Reviews moderation — gated on `content.manage`. Approve /
 * reject (3-state), edit content + media, delete. Each change busts the storefront
 * product pages so the change shows (or hides).
 */

const LIST = '/admin/catalog/reviews';

export async function setReviewStatusAction(id: string, status: string): Promise<ActionResult> {
  return runWrite('content.manage', async () => {
    if (!id) throw new Error('Missing review id.');
    await setReviewStatus(id, status as ReviewStatus);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function updateReviewAction(id: string, input: UpdateReviewInput): Promise<ActionResult> {
  return runWrite('content.manage', async () => {
    if (!id) throw new Error('Missing review id.');
    await updateReview(id, input);
    revalidateAdmin(LIST, `${LIST}/${id}`);
    revalidateStorefrontCatalog();
    return { id };
  });
}

export async function deleteReviewAction(id: string): Promise<ActionResult> {
  return runWrite('content.manage', async () => {
    if (!id) throw new Error('Missing review id.');
    await deleteReview(id);
    revalidateAdmin(LIST);
    revalidateStorefrontCatalog();
    return { id };
  });
}
