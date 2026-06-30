'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useState,
  type ReactNode,
} from 'react';
import type { WishlistItem } from '@/lib/cart/types';
import { addWishlistItemAction, removeWishlistItemAction, syncWishlistAction } from '@/lib/wishlist/actions';

const STORAGE_KEY = 'livano_wishlist';

// ── State ──────────────────────────────────────────────────────────────────
interface WishlistState {
  items: WishlistItem[];
}

type WishlistAction =
  | { type: 'ADD'; item: WishlistItem }
  | { type: 'REMOVE'; wishlistId: string }
  | { type: 'CLEAR' }
  | { type: 'HYDRATE'; items: WishlistItem[] };

function reducer(state: WishlistState, action: WishlistAction): WishlistState {
  switch (action.type) {
    case 'HYDRATE':
      return { items: action.items };
    case 'ADD': {
      if (state.items.some((i) => i.productId === action.item.productId)) return state;
      return { items: [action.item, ...state.items] };
    }
    case 'REMOVE':
      return { items: state.items.filter((i) => i.wishlistId !== action.wishlistId) };
    case 'CLEAR':
      return { items: [] };
    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────────────────────
interface WishlistContextValue {
  items: WishlistItem[];
  itemCount: number;
  isHydrated: boolean;
  addItem: (item: Omit<WishlistItem, 'wishlistId' | 'addedAt'>) => void;
  removeItem: (wishlistId: string) => void;
  removeByProductId: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;
  clearWishlist: () => void;
}

const WishlistContext = createContext<WishlistContextValue | null>(null);

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [] });
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    // Restore the wishlist from localStorage.
    let items: WishlistItem[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) items = JSON.parse(raw) as WishlistItem[];
    } catch {
      /* corrupted storage — ignore */
    }
    if (items.length) dispatch({ type: 'HYDRATE', items });
    setIsHydrated(true);

    // Reconcile to the server (non-blocking; device id is the server-set cookie).
    if (items.length) void syncWishlistAction(items.map((i) => i.productId));
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      /* quota — ignore */
    }
  }, [isHydrated, state.items]);

  const addItem = useCallback((item: Omit<WishlistItem, 'wishlistId' | 'addedAt'>) => {
    const wishlistId = `wl-${item.productId}-${Date.now()}`;
    dispatch({ type: 'ADD', item: { ...item, wishlistId, addedAt: new Date().toISOString() } });
    void addWishlistItemAction(item.productId);
  }, []);

  const removeItem = useCallback(
    (wishlistId: string) => {
      const found = state.items.find((i) => i.wishlistId === wishlistId);
      dispatch({ type: 'REMOVE', wishlistId });
      if (found) void removeWishlistItemAction(found.productId);
    },
    [state.items],
  );

  const removeByProductId = useCallback(
    (productId: string) => {
      const found = state.items.find((i) => i.productId === productId);
      if (found) {
        dispatch({ type: 'REMOVE', wishlistId: found.wishlistId });
        void removeWishlistItemAction(productId);
      }
    },
    [state.items],
  );

  const isInWishlist = useCallback(
    (productId: string) => state.items.some((i) => i.productId === productId),
    [state.items],
  );

  const clearWishlist = useCallback(() => {
    dispatch({ type: 'CLEAR' });
  }, []);

  return (
    <WishlistContext.Provider
      value={{
        items: state.items,
        itemCount: state.items.length,
        isHydrated,
        addItem,
        removeItem,
        removeByProductId,
        isInWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist(): WishlistContextValue {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
