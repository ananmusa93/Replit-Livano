'use server';

import {
  addWishlistItem,
  removeWishlistItem,
  syncWishlist,
  resolveDeviceIdFromCookie,
} from '@/lib/server/wishlist';

/**
 * Public storefront wishlist sync actions (fire-and-forget). The device id is
 * resolved server-side from an HttpOnly cookie — clients never supply it, so a
 * forged id can't poison another visitor's wishlist. localStorage is the UX source
 * of truth, so these never throw to the client; a sync failure just means the server
 * copy lags, reconciled on the next load.
 */

export async function addWishlistItemAction(productId: string): Promise<void> {
  try {
    await addWishlistItem(resolveDeviceIdFromCookie(), productId);
  } catch (err) {
    console.error('[wishlist] add sync failed:', err);
  }
}

export async function removeWishlistItemAction(productId: string): Promise<void> {
  try {
    await removeWishlistItem(resolveDeviceIdFromCookie(), productId);
  } catch (err) {
    console.error('[wishlist] remove sync failed:', err);
  }
}

export async function syncWishlistAction(productIds: string[]): Promise<void> {
  try {
    await syncWishlist(resolveDeviceIdFromCookie(), productIds);
  } catch (err) {
    console.error('[wishlist] reconcile sync failed:', err);
  }
}
