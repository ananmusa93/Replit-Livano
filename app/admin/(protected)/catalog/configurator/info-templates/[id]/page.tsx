import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getInfoTemplate } from '@/lib/server/admin/info-templates';
import { InfoTemplateEditor } from '@/components/admin/info-template-editor';

export const dynamic = 'force-dynamic';

export default async function EditInfoTemplatePage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const template = await getInfoTemplate(params.id);
  if (!template) notFound();
  return <InfoTemplateEditor initial={template} />;
}
