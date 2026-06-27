import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getCategory, listCategoryParents } from '@/lib/server/admin/categories';
import { getProductsByCategory } from '@/lib/server/admin/products';
import { CategoryEditor } from '@/components/admin/category-editor';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function EditCategoryPage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const [category, parents, relatedProducts] = await Promise.all([
    getCategory(params.id),
    listCategoryParents(params.id),
    getProductsByCategory(params.id),
  ]);
  if (!category) notFound();
  return <CategoryEditor initial={category} parents={parents} relatedProducts={relatedProducts} />;
}
