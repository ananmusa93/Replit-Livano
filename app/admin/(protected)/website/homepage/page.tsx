import { requireCapability } from '@/lib/auth/admin';
import { getHomeForEdit } from '@/lib/server/admin/home';
import { getBuilderOptions } from '@/lib/server/admin/builder-options';
import { VisualBuilder } from '@/components/admin/builder/visual-builder';

// Auth-gated + always fresh (reflects saves immediately).
export const dynamic = 'force-dynamic';

export default async function HomepageBuilderPage() {
  await requireCapability('content.manage');
  const [home, options] = await Promise.all([getHomeForEdit(), getBuilderOptions()]);

  return <VisualBuilder initialBlocks={home.blocks} updatedAt={home.updatedAt} options={options} />;
}
