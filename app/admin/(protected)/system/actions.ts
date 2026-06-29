'use server';

import {
  createStaffUser,
  updateStaffRole,
  updateStaffActive,
  resetStaffPassword,
  removeStaff,
  type CreateStaffInput,
} from '@/lib/server/admin/staff';
import { ensureCapability, revalidateAdmin } from '@/lib/server/admin/action-helpers';

/**
 * Server Actions for Staff & Roles (System) — gated on `staff.manage` (OWNER-only).
 * Self-lockout protection: the signed-in owner can't demote / deactivate / remove
 * THEMSELVES. The service-role data layer bypasses RLS, so authorization lives HERE.
 */

const LIST = '/admin/system';

export type StaffResult = { ok: true } | { ok: false; error: string };
export type StaffCredResult = { ok: true; tempPassword: string } | { ok: false; error: string };

export async function createStaffAction(input: CreateStaffInput): Promise<StaffCredResult> {
  const guard = await ensureCapability('staff.manage');
  if (!guard.ok) return { ok: false, error: guard.error };
  try {
    if (!input?.email?.trim()) return { ok: false, error: 'An email is required.' };
    const { tempPassword } = await createStaffUser(input);
    revalidateAdmin(LIST);
    return { ok: true, tempPassword };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not create the staff user.' };
  }
}

export async function updateStaffRoleAction(id: string, role: string): Promise<StaffResult> {
  const guard = await ensureCapability('staff.manage');
  if (!guard.ok) return { ok: false, error: guard.error };
  if (id === guard.session.id) return { ok: false, error: "You can't change your own role." };
  try {
    await updateStaffRole(id, role);
    revalidateAdmin(LIST);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not update the role.' };
  }
}

export async function updateStaffActiveAction(id: string, isActive: boolean): Promise<StaffResult> {
  const guard = await ensureCapability('staff.manage');
  if (!guard.ok) return { ok: false, error: guard.error };
  if (id === guard.session.id && !isActive) return { ok: false, error: "You can't deactivate yourself." };
  try {
    await updateStaffActive(id, isActive);
    revalidateAdmin(LIST);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not update the status.' };
  }
}

export async function resetStaffPasswordAction(id: string): Promise<StaffCredResult> {
  const guard = await ensureCapability('staff.manage');
  if (!guard.ok) return { ok: false, error: guard.error };
  try {
    const { tempPassword } = await resetStaffPassword(id);
    return { ok: true, tempPassword };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not reset the password.' };
  }
}

export async function removeStaffAction(id: string): Promise<StaffResult> {
  const guard = await ensureCapability('staff.manage');
  if (!guard.ok) return { ok: false, error: guard.error };
  if (id === guard.session.id) return { ok: false, error: "You can't remove yourself." };
  try {
    await removeStaff(id);
    revalidateAdmin(LIST);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Could not remove the staff member.' };
  }
}
