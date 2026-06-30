import 'server-only';
import { cookies } from 'next/headers';
import { getSupabaseAdmin } from '@/lib/supabase/admin';

/**
 * Server-side wishlist persistence (hybrid). Keyed by an anonymous device id that
 * is SERVER-ISSUED via an HttpOnly cookie — never trusted from client input. The
 * storefront syncs add/remove non-blocking (localStorage stays the UX source of
 * truth). When a device is later identified (checkout, …), its rows are linked to
 * the customer. Service-role only (RLS-private); writes are fire-and-forget from
 * the client, so failures are swallowed by the action wrappers.
 *
 * Why a cookie (not a client param): the device id is the identity used to link an
 * anonymous wishlist to a customer at checkout. If the client supplied it, a forged
 * id could claim another visitor's wishlist, and the public sync actions would accept
 * unlimited attacker-minted ids. A server-set HttpOnly cookie removes both.
 *
 * Remaining abuse hardening (needs infra, deliberately deferred): per-IP rate limiting
 * on the unauthenticated sync actions + a TTL/GC job for stale anonymous rows. The
 * per-device row cap below bounds a single runaway/abusive device infra-free.
 */

const DEVICE_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const DEVICE_COOKIE = 'livano_did';
const MAX_ROWS_PER_DEVICE = 300;

function validDevice(id: string | undefined | null): id is string {
  return typeof id === 'string' && DEVICE_RE.test(id);
}

function newDeviceId(): string {
  try {
    if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
  } catch {
    /* fall through */
  }
  return `dev-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
}

/**
 * Resolve the device id from a server-set HttpOnly cookie, creating one if absent.
 * MUST be called from a Server Action or Route Handler (it may set the cookie).
 */
export function resolveDeviceIdFromCookie(): string {
  const store = cookies();
  const existing = store.get(DEVICE_COOKIE)?.value;
  if (validDevice(existing)) return existing;
  const id = newDeviceId();
  try {
    store.set(DEVICE_COOKIE, id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 365,
      path: '/',
    });
  } catch {
    /* read-only context — caller still gets a usable (ephemeral) id */
  }
  return id;
}

/** Read-only device-id lookup (for linking at checkout; never creates a cookie). */
export function readDeviceIdFromCookie(): string | null {
  try {
    const id = cookies().get(DEVICE_COOKIE)?.value;
    return validDevice(id) ? id : null;
  } catch {
    return null;
  }
}

async function deviceRowCount(admin: ReturnType<typeof getSupabaseAdmin>, deviceId: string): Promise<number> {
  const { count } = await admin.from('wishlist_items').select('id', { count: 'exact', head: true }).eq('device_id', deviceId);
  return count ?? 0;
}

/** Upsert one wishlist row (idempotent; preserves an existing row's customer link). */
export async function addWishlistItem(deviceId: string, productId: string): Promise<void> {
  if (!validDevice(deviceId) || !productId) return;
  const admin = getSupabaseAdmin();
  if ((await deviceRowCount(admin, deviceId)) >= MAX_ROWS_PER_DEVICE) return; // per-device cap
  await admin
    .from('wishlist_items')
    .upsert({ device_id: deviceId, product_id: productId }, { onConflict: 'device_id,product_id', ignoreDuplicates: true });
}

export async function removeWishlistItem(deviceId: string, productId: string): Promise<void> {
  if (!validDevice(deviceId) || !productId) return;
  const admin = getSupabaseAdmin();
  await admin.from('wishlist_items').delete().eq('device_id', deviceId).eq('product_id', productId);
}

/** Reconcile the device's wishlist (upsert all current ids; never deletes — removals
 *  go through removeWishlistItem). on-conflict-do-nothing preserves customer links. */
export async function syncWishlist(deviceId: string, productIds: string[]): Promise<void> {
  if (!validDevice(deviceId) || !Array.isArray(productIds)) return;
  const ids = Array.from(new Set(productIds.filter(Boolean))).slice(0, MAX_ROWS_PER_DEVICE);
  if (!ids.length) return;
  const admin = getSupabaseAdmin();
  await admin
    .from('wishlist_items')
    .upsert(ids.map((product_id) => ({ device_id: deviceId, product_id })), { onConflict: 'device_id,product_id', ignoreDuplicates: true });
}

/** Link a device's anonymous wishlist rows to a customer (set on first identify).
 *  Best-effort analytics link: only fills NULL customer_id (never re-assigns an
 *  already-linked row), and the device id is the server-issued cookie value. */
export async function linkWishlistToCustomer(deviceId: string, customerId: string): Promise<void> {
  if (!validDevice(deviceId) || !customerId) return;
  const admin = getSupabaseAdmin();
  await admin.from('wishlist_items').update({ customer_id: customerId }).eq('device_id', deviceId).is('customer_id', null);
}
