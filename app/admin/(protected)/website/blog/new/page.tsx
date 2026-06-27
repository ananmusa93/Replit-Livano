import { requireCapability } from '@/lib/auth/admin';
import { BlogEditor } from '@/components/admin/blog-editor';

// Auth-gated; editing requires content.manage.
export const dynamic = 'force-dynamic';

export default async function NewBlogPostPage() {
  await requireCapability('content.manage');
  return <BlogEditor />;
}
