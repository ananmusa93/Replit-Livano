import { requireCapability } from '@/lib/auth/admin';
import { SizeEngineEditor } from '@/components/admin/size-engine-editor';

export const dynamic = 'force-dynamic';

export default async function NewSizeEnginePage() {
  await requireCapability('catalog.manage');
  return <SizeEngineEditor />;
}
