import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getReviewForAdmin } from '@/lib/server/admin/reviews';
import { ReviewEditor } from '@/components/admin/review-editor';

export const dynamic = 'force-dynamic';

export default async function ReviewEditPage({ params }: { params: { id: string } }) {
  await requireCapability('content.manage');
  const review = await getReviewForAdmin(params.id);
  if (!review) notFound();
  return <ReviewEditor review={review} />;
}
