import { requireCapability } from '@/lib/auth/admin';
import { listStaff } from '@/lib/server/admin/staff';
import { StaffManager } from '@/components/admin/staff-manager';

// Auth-gated (owner-only: staff.manage) + always fresh.
export const dynamic = 'force-dynamic';

export default async function SystemPage() {
  const session = await requireCapability('staff.manage');
  const staff = await listStaff();
  return <StaffManager staff={staff} currentUserId={session.id} />;
}
