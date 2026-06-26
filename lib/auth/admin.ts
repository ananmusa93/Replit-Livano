import 'server-only';
import { redirect } from 'next/navigation';
import { getSupabaseServer } from '@/lib/supabase/server';
import type { Profile } from '@/lib/supabase/types';
import { hasCapability, type Capability } from '@/lib/config/permissions';

/**
 * Admin auth seam — the SINGLE place the rest of the admin asks "who is the
 * current staff user, and what may they do?" (ARCHITECTURE §17 portability).
 * Swap the underlying provider here without touching any admin page.
 *
 * Authorization is by CAPABILITY (see lib/config/permissions.ts), never by the
 * raw role string — so adding scoped roles later needs no page changes.
 */

export type AdminSession = { id: string; profile: Profile };

/**
 * The current authenticated + active admin (user + profile), or null.
 * Read-only — safe to call from Server Components / layouts (no cookie writes;
 * middleware refreshes the session). Returns null when Supabase isn't configured.
 */
export async function getAdminUser(): Promise<AdminSession | null> {
  const supabase = getSupabaseServer();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const { data, error: pErr } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, is_active')
    .eq('id', user.id)
    .single();
  if (pErr || !data || !data.is_active) return null;

  return {
    id: user.id,
    profile: {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      role: data.role,
      isActive: data.is_active,
    },
  };
}

/** Require an authenticated, active admin; redirects to /admin/login otherwise. */
export async function requireAdmin(): Promise<AdminSession> {
  const admin = await getAdminUser();
  if (!admin) redirect('/admin/login');
  return admin;
}

/**
 * Require a specific capability. Redirects to /admin/login when unauthenticated,
 * or to /admin?forbidden=1 when the role lacks the capability.
 */
export async function requireCapability(cap: Capability): Promise<AdminSession> {
  const admin = await requireAdmin();
  if (!hasCapability(admin.profile.role, cap)) redirect('/admin?forbidden=1');
  return admin;
}
