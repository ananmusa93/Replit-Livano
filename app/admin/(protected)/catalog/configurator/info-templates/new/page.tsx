import { requireCapability } from '@/lib/auth/admin';
import { InfoTemplateEditor } from '@/components/admin/info-template-editor';

export const dynamic = 'force-dynamic';

export default async function NewInfoTemplatePage() {
  await requireCapability('catalog.manage');
  return <InfoTemplateEditor />;
}
