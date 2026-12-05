'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { cartApi } from '@/lib/api';
import type { CartResponse } from '@/types/api';

const EMPTY_CART: CartResponse = {
  gioHangId: 0,
  totalQuantity: 0,
  subtotal: 0,
  items: [],
};

interface CartContextValue {
  cart: CartResponse;
  loading: boolean;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  refreshCart: () => Promise<CartResponse>;
  addItem: (variantId: number, qty: number) => Promise<CartResponse>;
  updateItem: (itemId: number, qty: number) => Promise<CartResponse>;
  removeItem: (itemId: number) => Promise<CartResponse>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<CartResponse>(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    }
    setLoading(true);
    try {
      const res = await cartApi.get();
      const next = res.data || EMPTY_CART;
      setCart(next);
      return next;
    } catch {
      setCart(EMPTY_CART);
      return EMPTY_CART;
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      refreshCart();
    } else {
      setCart(EMPTY_CART);
      setDrawerOpen(false);
    }
  }, [user, refreshCart]);

  const addItem = useCallback(async (variantId: number, qty: number) => {
    const res = await cartApi.addItem(variantId, qty);
    setCart(res.data || EMPTY_CART);
    return res.data || EMPTY_CART;
  }, []);

  const updateItem = useCallback(async (itemId: number, qty: number) => {
    const res = await cartApi.updateItem(itemId, qty);
    setCart(res.data || EMPTY_CART);
    return res.data || EMPTY_CART;
  }, []);

  const removeItem = useCallback(async (itemId: number) => {
    const res = await cartApi.removeItem(itemId);
    setCart(res.data || EMPTY_CART);
    return res.data || EMPTY_CART;
  }, []);

  const clearCart = useCallback(async () => {
    await cartApi.clear();
    setCart(EMPTY_CART);
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        setDrawerOpen,
        refreshCart,
        addItem,
        updateItem,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
