import 'server-only';
import { revalidatePath } from 'next/cache';
import { getAdminUser } from '@/lib/auth/admin';
import { hasCapability, type Capability } from '@/lib/config/permissions';

/**
 * Shared Server Action helpers — the common envelope every admin write uses, so
 * the WHO-may-write check and the success/error shape never drift between modules
 * (phase1.md "Reusable services over page-specific logic").
 *
 * Authorization lives HERE (and in the route guards), not in DB write policies:
 * the service-role client bypasses RLS, so each action must prove the caller is
 * an active staff member with the required capability before reaching it.
 */

/** Uniform result returned by every admin action. */
export type ActionResult<T = { id: string }> =
  | ({ ok: true } & T)
  | { ok: false; error: string };

/** The minimal acting identity an action needs (id + role). */
export type ActorSession = { id: string; role: string };

export type CapabilityGuard =
  | { ok: true; session: ActorSession }
  | { ok: false; error: string };

/** Build a failure result. */
export function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

/**
 * Require the acting staff user to hold `cap`. Returns the actor on success, or a
 * ready-to-return error result (expired session / forbidden) on failure.
 *
 *   const guard = await ensureCapability('catalog.manage');
 *   if (!guard.ok) return guard;            // {ok:false,error} — return as-is
 *   await save(input, guard.session.id);
 */
export async function ensureCapability(cap: Capability): Promise<CapabilityGuard> {
  const session = await getAdminUser();
  if (!session) return fail('Your session has expired. Please sign in again.');
  if (!hasCapability(session.profile.role, cap)) {
    return fail('You do not have permission to perform this action.');
  }
  return { ok: true, session: { id: session.id, role: session.profile.role } };
}

/** Revalidate one or more admin paths after a successful write. */
export function revalidateAdmin(...paths: string[]): void {
  for (const p of paths) revalidatePath(p);
}

/**
 * Run a capability-gated write and normalize thrown errors into an ActionResult.
 * Keeps each module's action a one-liner around its data layer:
 *
 *   export const saveCategoryAction = (input: SaveCategoryInput) =>
 *     runWrite('catalog.manage', async (session) => {
 *       const { id } = await saveCategory(input, session.id);
 *       revalidateAdmin('/admin/catalog/categories', `/admin/catalog/categories/${id}`);
 *       return { id };
 *     });
 */
export async function runWrite<T extends Record<string, unknown>>(
  cap: Capability,
  fn: (session: ActorSession) => Promise<T>,
): Promise<ActionResult<T>> {
  const guard = await ensureCapability(cap);
  if (!guard.ok) return guard;
  try {
    const data = await fn(guard.session);
    return { ok: true, ...data };
  } catch (err) {
    return fail(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
  }
}
