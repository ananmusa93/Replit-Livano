import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getPageDef } from '@/lib/config/admin-pages';
import { getPageForEdit } from '@/lib/server/admin/pages';
import { PageEditor } from '@/components/admin/page-editor';

// Auth-gated; editing requires pages.manage.
export const dynamic = 'force-dynamic';

export default async function EditPagePage({ params }: { params: { slug: string } }) {
  await requireCapability('pages.manage');
  const def = getPageDef(params.slug);
  if (!def) notFound(); // only registry (system) pages are editable
  const page = await getPageForEdit(params.slug);
  if (!page) notFound();
  return <PageEditor def={def} initial={page} />;
}
