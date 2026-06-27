import { requireCapability } from '@/lib/auth/admin';
import { listCategoryParents } from '@/lib/server/admin/categories';
import { CategoryEditor } from '@/components/admin/category-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function NewCategoryPage() {
  await requireCapability('catalog.manage');
  const parents = await listCategoryParents();
  return <CategoryEditor parents={parents} />;
}
