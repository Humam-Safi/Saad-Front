// App-wide state: store settings & currency, signed-in user, cart.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, session, request as apiRequest } from './api.js';
import { useI18n } from './i18n.jsx';
import { money } from './format.js';

/* ---------------- Settings & currency ---------------- */
const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [currency, setCurrencyState] = useState(() => {
    try {
      return localStorage.getItem('saad.currency') || 'SYP';
    } catch {
      return 'SYP';
    }
  });
  const reload = useCallback(() => api.get('/settings').then(setSettings).catch(() => setSettings({ sizes: [] })), []);
  useEffect(() => {
    reload();
  }, [reload]);
  const setCurrency = (c) => {
    setCurrencyState(c);
    try {
      localStorage.setItem('saad.currency', c);
    } catch {
      /* ignore */
    }
  };
  const usdEnabled = Boolean(settings?.usd_rate);
  const value = { settings, reload, currency: usdEnabled ? currency : 'SYP', setCurrency, usdEnabled };
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);

/** Formats a price object that has both SYP and USD values. */
export function usePrice() {
  const { currency } = useSettings();
  const { lang } = useI18n();
  return useCallback(
    (syp, usd) => (currency === 'USD' && usd !== null && usd !== undefined ? money(usd, 'USD') : money(syp, 'SYP', lang)),
    [currency, lang],
  );
}

/* ---------------- Auth ---------------- */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => session.get());
  useEffect(() => {
    const sync = () => setAuth(session.get());
    window.addEventListener('saad:auth', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('saad:auth', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    session.set({ user: data.user, access_token: data.access_token, refresh_token: data.refresh_token });
    return data.user;
  }, []);
  const register = useCallback(async (payload) => {
    const data = await api.post('/auth/register', payload);
    session.set({ user: data.user, access_token: data.access_token, refresh_token: data.refresh_token });
    return data.user;
  }, []);
  const logout = useCallback(async () => {
    const s = session.get();
    session.clear();
    if (s?.refresh_token) api.post('/auth/logout', { refresh_token: s.refresh_token }).catch(() => {});
  }, []);
  const updateUser = useCallback((user) => {
    const s = session.get();
    if (s) session.set({ ...s, user });
  }, []);

  const value = useMemo(
    () => ({ user: auth?.user ?? null, isAdmin: auth?.user?.role === 'admin', login, register, logout, updateUser }),
    [auth, login, register, logout, updateUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/* ---------------- Cart ---------------- */
const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { user, isAdmin } = useAuth();
  const { lang } = useI18n();
  const [cart, setCart] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (isAdmin) return setCart(null);
    try {
      setCart(await api.get('/cart', { lang }));
    } catch {
      setCart(null);
    }
  }, [isAdmin, lang]);

  useEffect(() => {
    refresh();
  }, [refresh, user?.id]);

  const run = useCallback(async (fn) => {
    setBusy(true);
    try {
      const data = await fn();
      setCart(data);
      return data;
    } finally {
      setBusy(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      cart,
      count: cart?.items_count ?? 0,
      open,
      setOpen,
      busy,
      refresh,
      add: (product_id, size, quantity = 1) => run(() => request('/cart/items', 'POST', { product_id, size, quantity }, lang)),
      update: (itemId, patch) => run(() => request(`/cart/items/${itemId}`, 'PATCH', patch, lang)),
      remove: (itemId) => run(() => request(`/cart/items/${itemId}`, 'DELETE', undefined, lang)),
      clear: () => run(() => request('/cart', 'DELETE', undefined, lang)),
      reset: () => setCart((c) => (c ? { ...c, items: [], items_count: 0, subtotal: 0, savings: 0 } : c)),
    }),
    [cart, open, busy, refresh, run, lang],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

function request(path, method, body, lang) {
  return apiRequest(path, { method, body, query: { lang } });
}

export const useCart = () => useContext(CartContext);
