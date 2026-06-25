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
import type { CartItem } from './types';

const STORAGE_KEY = 'livano_cart';

// ── State ──────────────────────────────────────────────────────────────────
interface CartState {
  items: CartItem[];
}

type CartAction =
  | { type: 'ADD'; item: CartItem }
  | { type: 'REMOVE'; cartId: string }
  | { type: 'UPDATE_QTY'; cartId: string; qty: number }
  | { type: 'CLEAR' }
  | { type: 'HYDRATE'; items: CartItem[] };

function reducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'HYDRATE':
      return { items: action.items };
    case 'ADD': {
      // If same product + same config summary already in cart, increment qty
      const existing = state.items.findIndex(
        (i) => i.productId === action.item.productId && i.configSummary.he === action.item.configSummary.he,
      );
      if (existing !== -1) {
        const updated = [...state.items];
        updated[existing] = { ...updated[existing], quantity: updated[existing].quantity + action.item.quantity };
        return { items: updated };
      }
      return { items: [...state.items, action.item] };
    }
    case 'REMOVE':
      return { items: state.items.filter((i) => i.cartId !== action.cartId) };
    case 'UPDATE_QTY':
      return {
        items: state.items.map((i) =>
          i.cartId === action.cartId ? { ...i, quantity: Math.max(1, action.qty) } : i,
        ),
      };
    case 'CLEAR':
      return { items: [] };
    default:
      return state;
  }
}

// ── Context ────────────────────────────────────────────────────────────────
interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isHydrated: boolean;
  addItem: (item: Omit<CartItem, 'cartId'>) => void;
  removeItem: (cartId: string) => void;
  updateQuantity: (cartId: string, qty: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, { items: [] });
  const [isHydrated, setIsHydrated] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const items = JSON.parse(raw) as CartItem[];
        dispatch({ type: 'HYDRATE', items });
      }
    } catch {
      // Corrupted storage — start fresh
    }
    setIsHydrated(true);
  }, []);

  // Persist to localStorage only after hydration (prevents overwriting before reading)
  useEffect(() => {
    if (!isHydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
    } catch {
      // Storage quota exceeded — ignore
    }
  }, [isHydrated, state.items]);

  const addItem = useCallback((item: Omit<CartItem, 'cartId'>) => {
    const cartId = `${item.productId}-${Date.now()}`;
    dispatch({ type: 'ADD', item: { ...item, cartId } });
  }, []);

  const removeItem = useCallback((cartId: string) => {
    dispatch({ type: 'REMOVE', cartId });
  }, []);

  const updateQuantity = useCallback((cartId: string, qty: number) => {
    dispatch({ type: 'UPDATE_QTY', cartId, qty });
  }, []);

  const clearCart = useCallback(() => {
    dispatch({ type: 'CLEAR' });
  }, []);

  const itemCount = state.items.reduce((s, i) => s + i.quantity, 0);
  const subtotal = state.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);

  return (
    <CartContext.Provider value={{ items: state.items, itemCount, subtotal, isHydrated, addItem, removeItem, updateQuantity, clearCart }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
