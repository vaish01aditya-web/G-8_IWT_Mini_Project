import React, { createContext, useContext, useMemo, useState, useEffect } from 'react';
import { createOrder } from '../services/api';

const OrderContext = createContext(null);

const STORAGE_KEYS = {
  CART: 'central_perk_cart_v1',
  TABLE: 'central_perk_table_v1',
};

function getInitialTableFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const tableParam = params.get('table');
  if (tableParam) {
    const parsed = parseInt(tableParam, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 20) {
      return { table: String(parsed), fromQr: true };
    }
  }
  const saved = localStorage.getItem(STORAGE_KEYS.TABLE);
  if (saved) {
    return { table: saved, fromQr: false };
  }
  return { table: '', fromQr: false };
}

function loadCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CART);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function OrderProvider({ children }) {
  const initialTableInfo = useMemo(() => getInitialTableFromUrl(), []);

  const [cart, setCart] = useState(() => loadCart());
  const [tableNumber, setTableNumberState] = useState(initialTableInfo.table);
  const [tableFromQr, setTableFromQr] = useState(initialTableInfo.fromQr);
  const [isTableConfirmed, setIsTableConfirmed] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
  }, [cart]);

  const setTableNumber = (value, fromQr = false) => {
    const cleaned = value ? String(value).replace(/\D/g, '') : '';
    setTableNumberState(cleaned);
    setTableFromQr(fromQr);
    setIsTableConfirmed(false);
    if (cleaned) {
      localStorage.setItem(STORAGE_KEYS.TABLE, cleaned);
    } else {
      localStorage.removeItem(STORAGE_KEYS.TABLE);
    }
  };

  const addToCart = (item, variantObj) => {
    const cartKey = `${item.id}__${variantObj.label}`;
    setCart((prev) => {
      const existingIndex = prev.findIndex((c) => c.cartKey === cartKey);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + 1,
        };
        return updated;
      }
      return [
        ...prev,
        {
          cartKey,
          id: item.id,
          name: item.name,
          dietary: item.dietary,
          cuisine: item.cuisine,
          section: item.section,
          variant: variantObj.label,
          unitPrice: variantObj.price,
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQuantity = (cartKey, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (cartKey) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const clearCart = () => {
    setCart([]);
    setIsTableConfirmed(false);
  };

  const cartTotals = useMemo(() => {
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const gst = Number((subtotal * 0.05).toFixed(2));
    const grandTotal = Number((subtotal + gst).toFixed(2));
    return { itemCount, subtotal, gst, grandTotal };
  }, [cart]);

  // Submits order to PostgreSQL backend; server enforces NEW + PENDING
  const placeOrder = async ({ paymentMethod }) => {
    const payload = {
      tableNumber: Number(tableNumber),
      paymentMethod,
      items: cart.map((c) => ({
        id: c.id,
        itemName: c.name,
        category: c.section,
        dietaryType: c.dietary,
        variant: c.variant,
        quantity: c.quantity,
        unitPriceInr: c.unitPrice,
      })),
    };

    const res = await createOrder(payload);
    clearCart();
    return res.order;
  };

  const value = {
    cart,
    cartTotals,
    tableNumber,
    tableFromQr,
    isTableConfirmed,
    setIsTableConfirmed,
    setTableNumber,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    placeOrder,
  };

  return <OrderContext.Provider value={value}>{children}</OrderContext.Provider>;
}

export function useOrders() {
  const ctx = useContext(OrderContext);
  if (!ctx) {
    throw new Error('useOrders must be used within an OrderProvider');
  }
  return ctx;
}
