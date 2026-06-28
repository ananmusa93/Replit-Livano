import { requireCapability } from '@/lib/auth/admin';
import { LandingCreateForm } from '@/components/admin/builder/landing-create-form';

export const dynamic = 'force-dynamic';

export default async function NewLandingPage() {
  await requireCapability('content.manage');
  return <LandingCreateForm />;
}
