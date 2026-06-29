'use server';

import { setReviewVisible, deleteReview } from '@/lib/server/admin/reviews';
import { runWrite, revalidateAdmin, type ActionResult } from '@/lib/server/admin/action-helpers';
import { revalidateStorefrontCatalog } from '@/lib/server/admin/revalidate-storefront';

/**
 * Server Actions for Reviews moderation — gated on `content.manage` (UGC). The
 * service-role data layer bypasses RLS, so authorization lives HERE. Approving /
 * hiding / deleting busts the storefront product pages so the change shows.
 */

const LIST = '/admin/catalog/reviews';

export async function setReviewVisibleAction(id: string, visible: boolean): Promise<ActionResult> {
  return runWrite('content.manage', async () => {
    if (!id) throw new Error('Missing review id.');
    await setReviewVisible(id, visible);
    revalidateAdmin(LIST);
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
