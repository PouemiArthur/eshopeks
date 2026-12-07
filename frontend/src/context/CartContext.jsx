import React, { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { apiClient, extractErrorMessage } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [], totalCents: 0 });
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCart({ items: [], totalCents: 0 });
      return;
    }
    setLoading(true);
    try {
      const { data } = await apiClient.get('/cart');
      setCart(data);
    } catch {
      // silently ignore; UI can retry via user action
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(async (productId, quantity = 1) => {
    try {
      const { data } = await apiClient.post('/cart/items', { productId, quantity });
      setCart(data);
      return { success: true };
    } catch (error) {
      return { success: false, message: extractErrorMessage(error, 'Could not add item to cart.') };
    }
  }, []);

  const updateQuantity = useCallback(async (itemId, quantity) => {
    const { data } = await apiClient.put(`/cart/items/${itemId}`, { quantity });
    setCart(data);
  }, []);

  const removeFromCart = useCallback(async (itemId) => {
    const { data } = await apiClient.delete(`/cart/items/${itemId}`);
    setCart(data);
  }, []);

  const clearCart = useCallback(async () => {
    await apiClient.delete('/cart');
    setCart({ items: [], totalCents: 0 });
  }, []);

  const itemCount = useMemo(
    () => cart.items.reduce((sum, item) => sum + item.quantity, 0),
    [cart.items]
  );

  const value = useMemo(
    () => ({ cart, loading, itemCount, refreshCart, addToCart, updateQuantity, removeFromCart, clearCart }),
    [cart, loading, itemCount, refreshCart, addToCart, updateQuantity, removeFromCart, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within a CartProvider');
  return ctx;
}
