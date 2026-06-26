import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getProductForEdit, listCategoryOptions } from '@/lib/server/admin/products';
import { ProductForm } from '@/components/admin/product-form';

// Auth-gated; editing requires catalog.manage.
export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const [product, categories] = await Promise.all([
    getProductForEdit(params.id),
    listCategoryOptions(),
  ]);
  if (!product) notFound();
  return <ProductForm initial={product} categories={categories} />;
}
