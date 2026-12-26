import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);
export const useAuth = () => useStore().auth;
export const useCart = () => useStore().cart;
export const useConfig = () => useStore().config;

const CART_KEY = 'eden_cart_v1';
const readCart = () => {
  try {
    const v = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(v) ? v.filter((i) => Number.isInteger(i?.variantId) && Number.isInteger(i?.qty) && i.qty > 0).slice(0, 30) : [];
  } catch { return []; }
};

export function Providers({ children }) {
  const [config, setConfig] = useState({ loaded: false, pgMode: '', providers: {}, kakaoChannelUrl: '', shipping: { fee: 2500, freeOver: 50000 }, shop: {} });
  const [auth, setAuth] = useState({ loaded: false, user: null });
  const [items, setItems] = useState(readCart);

  useEffect(() => {
    api('/config').then((c) => setConfig({ ...c, loaded: true })).catch(() => setConfig((c) => ({ ...c, loaded: true })));
    api('/me').then((r) => setAuth({ loaded: true, user: r.user })).catch(() => setAuth({ loaded: true, user: null }));
  }, []);

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch { /* 저장 불가 */ }
  }, [items]);

  const refreshMe = useCallback(async () => {
    const r = await api('/me');
    setAuth({ loaded: true, user: r.user });
    return r.user;
  }, []);
  const logout = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* 이미 로그아웃 */ }
    setAuth({ loaded: true, user: null });
  }, []);

  const cart = useMemo(() => ({
    items,
    count: items.reduce((a, i) => a + i.qty, 0),
    add: (variantId, qty = 1) => setItems((cur) => {
      const f = cur.find((i) => i.variantId === variantId);
      if (f) return cur.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(20, i.qty + qty) } : i));
      return [...cur, { variantId, qty: Math.min(20, qty) }].slice(0, 30);
    }),
    setQty: (variantId, qty) => setItems((cur) => cur.map((i) => (i.variantId === variantId ? { ...i, qty: Math.max(1, Math.min(20, qty)) } : i))),
    remove: (variantId) => setItems((cur) => cur.filter((i) => i.variantId !== variantId)),
    clear: () => setItems([]),
  }), [items]);

  const value = useMemo(() => ({ config, auth: { ...auth, refreshMe, logout }, cart }), [config, auth, refreshMe, logout, cart]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
