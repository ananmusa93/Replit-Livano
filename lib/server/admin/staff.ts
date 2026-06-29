import 'server-only';
import { randomBytes } from 'crypto';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
import { ROLE_CAPABILITIES } from '@/lib/config/permissions';

/**
 * Admin Staff & Roles data layer (System). Manages admin/staff accounts via the
 * SERVICE-ROLE Supabase Auth admin API + the `profiles` table (0002). WHO may call
 * these is gated by `staff.manage` (owner-only) in the Server Actions, with
 * self-lockout protection there. Creating a user with `user_metadata.role` lets the
 * 0002 `handle_new_admin_user` trigger provision an ACTIVE profile in that role.
 *
 * Temp passwords are generated server-side and returned ONCE to the owner (never
 * logged/stored); the staff member should change it after first sign-in.
 */

export type StaffRow = {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  lastSignInAt: string | null;
};

/** Roles the owner may assign (the known, authorizable roles). */
export const ASSIGNABLE_ROLES = Object.keys(ROLE_CAPABILITIES); // ['owner','admin']

function assertAssignableRole(role: string): void {
  if (!ASSIGNABLE_ROLES.includes(role)) throw new Error('Invalid role.');
}

/** A reasonably strong, URL-safe temp password (shown once). */
function genTempPassword(): string {
  return randomBytes(9).toString('base64url') + 'A9'; // ~14 chars, guarantees a letter + digit
}

export async function listStaff(): Promise<StaffRow[]> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin
    .from('profiles')
    .select('id, email, full_name, role, is_active, created_at')
    .order('created_at', { ascending: true });
  if (error || !data) return [];

  // Last sign-in comes from auth.users (paginate listUsers → id map; a hard page
  // cap guards against an unbounded loop).
  const lastSignIn = new Map<string, string | null>();
  try {
    const perPage = 200;
    for (let page = 1; page <= 50; page++) {
      const { data: usersData } = await admin.auth.admin.listUsers({ page, perPage });
      const users = usersData?.users ?? [];
      for (const u of users) lastSignIn.set(u.id, u.last_sign_in_at ?? null);
      if (users.length < perPage) break;
    }
  } catch {
    /* non-fatal — just omit last sign-in */
  }

  return data.map((r) => ({
    id: r.id as string,
    email: (r.email as string) ?? '',
    fullName: (r.full_name as string) ?? '',
    role: (r.role as string) ?? 'pending',
    isActive: !!r.is_active,
    createdAt: (r.created_at as string) ?? '',
    lastSignInAt: lastSignIn.get(r.id as string) ?? null,
  }));
}

export interface CreateStaffInput {
  email: string;
  fullName: string;
  role: string;
}

export async function createStaffUser(input: CreateStaffInput): Promise<{ id: string; tempPassword: string }> {
  const email = input.email.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('A valid email is required.');
  assertAssignableRole(input.role);

  const admin = getSupabaseAdmin();
  const tempPassword = genTempPassword();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: { full_name: input.fullName.trim(), role: input.role },
  });
  if (error || !data?.user) {
    if ((error?.message || '').toLowerCase().includes('already')) {
      throw new Error('A user with that email already exists.');
    }
    throw new Error(error?.message || 'Could not create the staff user.');
  }
  // The 0002 trigger creates the profile (active in the metadata role). Belt-and-
  // suspenders: ensure the profile reflects the role + active (in case the trigger
  // is absent on an older DB).
  await admin
    .from('profiles')
    .update({ role: input.role, is_active: true, full_name: input.fullName.trim() })
    .eq('id', data.user.id);

  return { id: data.user.id as string, tempPassword };
}

export async function updateStaffRole(id: string, role: string): Promise<void> {
  assertAssignableRole(role);
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('profiles').update({ role }).eq('id', id).select('id').maybeSingle();
  if (error) throw new Error(error.message || 'Could not update the role.');
  if (!data) throw new Error('Staff member not found.');
}

export async function updateStaffActive(id: string, isActive: boolean): Promise<void> {
  const admin = getSupabaseAdmin();
  const { data, error } = await admin.from('profiles').update({ is_active: isActive }).eq('id', id).select('id').maybeSingle();
  if (error) throw new Error(error.message || 'Could not update the status.');
  if (!data) throw new Error('Staff member not found.');
}

export async function resetStaffPassword(id: string): Promise<{ tempPassword: string }> {
  const admin = getSupabaseAdmin();
  const tempPassword = genTempPassword();
  const { error } = await admin.auth.admin.updateUserById(id, { password: tempPassword });
  if (error) throw new Error(error.message || 'Could not reset the password.');
  return { tempPassword };
}

export async function removeStaff(id: string): Promise<void> {
  const admin = getSupabaseAdmin();
  // Deleting the auth user cascade-deletes the profile (FK on delete cascade, 0002).
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) throw new Error(error.message || 'Could not remove the staff member.');
}
