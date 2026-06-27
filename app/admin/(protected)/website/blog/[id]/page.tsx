import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getBlogPostForEdit } from '@/lib/server/admin/blog';
import { BlogEditor } from '@/components/admin/blog-editor';

// Auth-gated; editing requires content.manage.
export const dynamic = 'force-dynamic';

export default async function EditBlogPostPage({ params }: { params: { id: string } }) {
  await requireCapability('content.manage');
  const post = await getBlogPostForEdit(params.id);
  if (!post) notFound();
  return <BlogEditor initial={post} />;
}
