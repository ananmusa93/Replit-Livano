import { requireCapability } from '@/lib/auth/admin';
import { getHomeForEdit } from '@/lib/server/admin/home';
import { listCategoryOptions, listCollectionOptions, listProductOptions } from '@/lib/server/admin/products';
import { VisualBuilder } from '@/components/admin/builder/visual-builder';

// Auth-gated + always fresh (reflects saves immediately).
export const dynamic = 'force-dynamic';

export default async function HomepageBuilderPage() {
  await requireCapability('content.manage');
  const [home, collections, categories, products] = await Promise.all([
    getHomeForEdit(),
    listCollectionOptions(),
    listCategoryOptions(),
    listProductOptions(),
  ]);

  // Surface the category type (item/room/brand) as the picker's badge + search text.
  const categoryOptions = categories.map((c) => ({ id: c.id, name: c.name, meta: c.type }));

  return (
    <VisualBuilder
      initialBlocks={home.blocks}
      updatedAt={home.updatedAt}
      options={{ collections, categories: categoryOptions, products }}
    />
  );
}
