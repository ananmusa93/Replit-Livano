'use client';

import { useCart } from '@/lib/cart/context';

/** Live cart item-count bubble. Hidden until hydrated and when the cart is empty. */
export function CartCountBadge() {
  const { itemCount, isHydrated } = useCart();
  if (!isHydrated || itemCount === 0) return null;
  return (
    <span className="absolute -end-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-clay px-1 text-[10px] font-semibold text-white tabular-nums">
      {itemCount}
    </span>
  );
}
