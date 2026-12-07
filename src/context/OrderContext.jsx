import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { playNewOrderChime } from '../utils/sound';

const OrderContext = createContext(null);

const STORAGE_KEYS = {
  ORDERS: 'central_perk_orders_v1',
  TOKEN_COUNTER: 'central_perk_token_counter_v1',
  CART: 'central_perk_cart_v1',
  TABLE: 'central_perk_table_v1',
};

const CHANNEL_NAME = 'central_perk_realtime_sync';

export const ORDER_STATUSES = [
  'New Order',
  'Preparing',
  'Ready to Serve',
  'Completed',
];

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

function getSeedOrders() {
  const now = Date.now();
  return [
    {
      id: 'ORD-DEMO-100',
      tokenNumber: 'CP-100',
      tableNumber: '3',
      items: [
        {
          id: 'dish-ross-moist-maker',
          name: "Ross's Moist-Maker Club Platter",
          dietary: 'Non-Veg',
          variant: 'Half',
          unitPrice: 329,
          quantity: 1,
        },
        {
          id: 'drink-orange-couch-cold-coffee',
          name: 'The Orange Couch Cold Coffee',
          dietary: 'Veg',
          variant: '400ml',
          unitPrice: 219,
          quantity: 2,
        },
      ],
      subtotal: 767,
      gst: 38.35,
      grandTotal: 805.35,
      paymentMethod: 'UPI (GPay / PhonePe)',
      paymentStatus: 'Paid',
      transactionId: 'CPTXN948201',
      status: 'Preparing',
      createdAt: new Date(now - 8 * 60 * 1000).toISOString(),
    },
    {
      id: 'ORD-DEMO-099',
      tokenNumber: 'CP-099',
      tableNumber: '6',
      items: [
        {
          id: 'dish-paneer-tikka-masala',
          name: "Monica's Signature Paneer Tikka Masala",
          dietary: 'Veg',
          variant: 'Full',
          unitPrice: 519,
          quantity: 1,
        },
        {
          id: 'sub-naan-kulcha-basket',
          name: 'Artisanal Butter Naan & Garlic Kulcha Basket',
          dietary: 'Veg',
          variant: 'Half',
          unitPrice: 149,
          quantity: 1,
        },
      ],
      subtotal: 668,
      gst: 33.4,
      grandTotal: 701.4,
      paymentMethod: 'Credit / Debit Card',
      paymentStatus: 'Paid',
      transactionId: 'CPTXN948154',
      status: 'Completed',
      createdAt: new Date(now - 34 * 60 * 1000).toISOString(),
    },
  ];
}

function loadOrders() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ORDERS);
    if (raw === null) {
      const seeded = getSeedOrders();
      localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(seeded));
      if (localStorage.getItem(STORAGE_KEYS.TOKEN_COUNTER) === null) {
        localStorage.setItem(STORAGE_KEYS.TOKEN_COUNTER, '100');
      }
      return seeded;
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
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

  const [orders, setOrders] = useState(() => loadOrders());
  const [cart, setCart] = useState(() => loadCart());
  const [tableNumber, setTableNumberState] = useState(initialTableInfo.table);
  const [tableFromQr, setTableFromQr] = useState(initialTableInfo.fromQr);
  const [isTableConfirmed, setIsTableConfirmed] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [latestIncomingToken, setLatestIncomingToken] = useState(null);

  const channelRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // BroadcastChannel & localStorage cross-tab sync
  useEffect(() => {
    if ('BroadcastChannel' in window) {
      channelRef.current = new BroadcastChannel(CHANNEL_NAME);
      channelRef.current.onmessage = (event) => {
        const { type, payload } = event.data || {};
        if (type === 'ORDERS_UPDATED' && Array.isArray(payload?.orders)) {
          setOrders(payload.orders);
          if (payload.newOrderToken) {
            setLatestIncomingToken(payload.newOrderToken);
            if (soundEnabledRef.current) {
              playNewOrderChime();
            }
          }
        }
      };
    }

    const handleStorage = (e) => {
      if (e.key === STORAGE_KEYS.ORDERS && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setOrders((prev) => {
            if (parsed.length > prev.length && parsed[0]?.tokenNumber) {
              setLatestIncomingToken(parsed[0].tokenNumber);
              if (soundEnabledRef.current) {
                playNewOrderChime();
              }
            }
            return parsed;
          });
        } catch {
          // ignore malformed storage
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      if (channelRef.current) {
        channelRef.current.close();
      }
    };
  }, []);

  // Persist cart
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

  const persistAndBroadcastOrders = (nextOrders, newOrderToken = null) => {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(nextOrders));
    setOrders(nextOrders);
    if (channelRef.current) {
      channelRef.current.postMessage({
        type: 'ORDERS_UPDATED',
        payload: { orders: nextOrders, newOrderToken },
      });
    }
  };

  // Cart Operations (distinct item + variant combination)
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

  // Create paid order & generate sequential Common Token Number
  const placeOrder = ({ paymentMethod, transactionId }) => {
    const latestCounterRaw = localStorage.getItem(STORAGE_KEYS.TOKEN_COUNTER);
    const currentCounter = latestCounterRaw ? parseInt(latestCounterRaw, 10) : 100;
    const nextCounter = (Number.isNaN(currentCounter) ? 100 : currentCounter) + 1;
    localStorage.setItem(STORAGE_KEYS.TOKEN_COUNTER, String(nextCounter));

    const tokenNumber = `CP-${nextCounter}`;
    const order = {
      id: `ORD-${Date.now().toString().slice(-6)}`,
      tokenNumber,
      tableNumber: String(tableNumber),
      items: cart.map((c) => ({
        id: c.id,
        name: c.name,
        dietary: c.dietary,
        variant: c.variant,
        unitPrice: c.unitPrice,
        quantity: c.quantity,
      })),
      subtotal: cartTotals.subtotal,
      gst: cartTotals.gst,
      grandTotal: cartTotals.grandTotal,
      paymentMethod,
      paymentStatus: 'Paid',
      transactionId,
      status: 'New Order',
      createdAt: new Date().toISOString(),
    };

    const currentOrders = loadOrders();
    const updatedOrders = [order, ...currentOrders];
    persistAndBroadcastOrders(updatedOrders, tokenNumber);
    clearCart();
    return order;
  };

  const updateOrderStatus = (orderId, nextStatus) => {
    const currentOrders = loadOrders();
    const updatedOrders = currentOrders.map((ord) =>
      ord.id === orderId ? { ...ord, status: nextStatus } : ord
    );
    persistAndBroadcastOrders(updatedOrders);
  };

  const resetDemoOrders = () => {
    const seeded = getSeedOrders();
    localStorage.setItem(STORAGE_KEYS.TOKEN_COUNTER, '100');
    persistAndBroadcastOrders(seeded);
    setLatestIncomingToken(null);
  };

  const clearIncomingAlert = () => setLatestIncomingToken(null);

  const value = {
    orders,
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
    updateOrderStatus,
    resetDemoOrders,
    soundEnabled,
    setSoundEnabled,
    latestIncomingToken,
    clearIncomingAlert,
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
