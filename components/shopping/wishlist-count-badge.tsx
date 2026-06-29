'use client';

import { useWishlist } from '@/lib/wishlist/context';

/** Live wishlist item-count bubble. Hidden until hydrated and when empty. */
export function WishlistCountBadge() {
  const { itemCount, isHydrated } = useWishlist();
  if (!isHydrated || itemCount === 0) return null;
  return (
    <span className="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-clay px-1 text-[10px] font-semibold text-white tabular-nums">
      {itemCount}
    </span>
  );
}
