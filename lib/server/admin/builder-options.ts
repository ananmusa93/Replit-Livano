import 'server-only';
import { listCategoryOptions, listCollectionOptions, listProductOptions } from '@/lib/server/admin/products';
import type { BuilderOptions } from '@/components/admin/builder/block-editor';

/** Entity options for the Visual Builder's manual pickers (collections / categories / products). */
export async function getBuilderOptions(): Promise<BuilderOptions> {
  const [collections, categories, products] = await Promise.all([
    listCollectionOptions(),
    listCategoryOptions(),
    listProductOptions(),
  ]);
  // Surface the category type (item/room/brand) as the picker badge + search text.
  return { collections, categories: categories.map((c) => ({ id: c.id, name: c.name, meta: c.type })), products };
}
