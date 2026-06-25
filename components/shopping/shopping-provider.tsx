'use client';

import type { ReactNode } from 'react';
import { CartProvider } from '@/lib/cart/context';
import { WishlistProvider } from '@/lib/wishlist/context';

/** Single wrapper that mounts cart + wishlist providers. Add to the locale layout. */
export function ShoppingProvider({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <WishlistProvider>{children}</WishlistProvider>
    </CartProvider>
  );
}
