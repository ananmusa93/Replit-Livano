import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { getSupabaseServer } from '@/lib/supabase/server';
import { getSupabaseAdmin } from '@/lib/supabase/admin';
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
/**
 * Read a staff member's profile via the SERVICE-ROLE client (RLS-independent),
 * keyed by an ALREADY-AUTHENTICATED user id. The user's own RLS-protected row
 * (policy "profiles read own": auth.uid() = id) is NOT reliably readable inside
 * the same request that established the session — the session JWT isn't attached
 * to the immediately-following PostgREST read, so auth.uid() is NULL, the read
 * returns 0 rows, and the gate produces a false "inactive". The authorization
 * read therefore goes through the admin client — the deterministic source of
 * truth 0002's design already prescribes. Safe: the caller has verified the user
 * (signInWithPassword / getUser); we only ever read THAT user's own row, by id.
 * Returns null on any failure (e.g. service role not configured).
 */
export async function readAdminProfile(userId: string): Promise<Profile | null> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from('profiles')
      .select('id, email, full_name, role, is_active')
      .eq('id', userId)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      role: data.role,
      isActive: data.is_active,
    };
  } catch {
    return null;
  }
}

/**
 * `React.cache`-wrapped so the layout's `requireAdmin` and the page's
 * `requireCapability` share ONE resolution per request — instead of each doing its
 * own `getUser()` network round-trip + profile read, which made every navigation
 * pay the auth cost twice.
 */
export const getAdminUser = cache(async (): Promise<AdminSession | null> => {
  const supabase = getSupabaseServer();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) return null;

  const profile = await readAdminProfile(user.id);
  if (!profile || !profile.isActive) return null;

  return { id: user.id, profile };
});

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
