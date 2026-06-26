import 'server-only';
import { NextResponse } from 'next/server';
import { getAdminUser, type AdminSession } from '@/lib/auth/admin';
import { hasCapability, type Capability } from '@/lib/config/permissions';

/**
 * Capability guard for **Route Handlers** (the admin JSON/upload APIs).
 *
 * Mirrors lib/auth/admin.ts `requireCapability`, but returns a Response instead
 * of redirecting (route handlers can't redirect to a login page meaningfully).
 * Every /api/admin/* route calls this first — the service-role client is only
 * reached AFTER the caller is proven to be an active staff user with the cap.
 */
export type ApiGuard =
  | { ok: true; session: AdminSession }
  | { ok: false; response: NextResponse };

export async function guardCapability(cap: Capability): Promise<ApiGuard> {
  const session = await getAdminUser();
  if (!session) {
    return { ok: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (!hasCapability(session.profile.role, cap)) {
    return { ok: false, response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { ok: true, session };
}
