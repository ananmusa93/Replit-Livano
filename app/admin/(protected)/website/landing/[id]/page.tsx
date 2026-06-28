import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getLandingForEdit } from '@/lib/server/admin/landing';
import { getBuilderOptions } from '@/lib/server/admin/builder-options';
import { VisualBuilder } from '@/components/admin/builder/visual-builder';

export const dynamic = 'force-dynamic';

export default async function LandingBuilderPage({ params }: { params: { id: string } }) {
  await requireCapability('content.manage');
  const [page, options] = await Promise.all([getLandingForEdit(params.id), getBuilderOptions()]);
  if (!page) notFound();

  const name = page.title.en || page.title.he || 'Landing page';

  return (
    <VisualBuilder
      initialBlocks={page.blocks}
      updatedAt={page.updatedAt}
      options={options}
      target={{ kind: 'landing', id: page.id, slug: page.slug }}
      pageTitle={name}
      showStatus
      initialStatus={page.status}
      previewHref={`/api/preview?redirect=/lp/${page.slug}`}
    />
  );
}
