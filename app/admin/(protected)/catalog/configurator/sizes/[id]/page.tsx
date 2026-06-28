import { notFound } from 'next/navigation';
import { requireCapability } from '@/lib/auth/admin';
import { getSizeEngine } from '@/lib/server/admin/size-engines';
import { SizeEngineEditor } from '@/components/admin/size-engine-editor';

export const dynamic = 'force-dynamic';

export default async function EditSizeEnginePage({ params }: { params: { id: string } }) {
  await requireCapability('catalog.manage');
  const engine = await getSizeEngine(params.id);
  if (!engine) notFound();
  return <SizeEngineEditor initial={engine} />;
}
