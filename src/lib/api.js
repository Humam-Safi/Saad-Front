// API client: auth tokens, automatic refresh, guest cart token, friendly errors.
export const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://localhost:4000').replace(/\/$/, '');
const BASE = `${API_ORIGIN}/api/v1`;

const AUTH_KEY = 'saad.auth';
const CART_KEY = 'saad.cartToken';

const storage = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value === null || value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private mode */
    }
  },
};

export const session = {
  get: () => storage.get(AUTH_KEY),
  set: (value) => {
    storage.set(AUTH_KEY, value);
    window.dispatchEvent(new Event('saad:auth'));
  },
  clear: () => session.set(null),
  cartToken: () => storage.get(CART_KEY),
  setCartToken: (t) => storage.set(CART_KEY, t),
};

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || 'تعذّر الاتصال بالخادم');
    this.status = status;
    this.code = body?.error?.code || (status === 0 ? 'NETWORK' : 'ERROR');
    this.details = body?.error?.details;
  }
}

let refreshing = null;
async function refreshTokens() {
  const s = session.get();
  if (!s?.refresh_token) return false;
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refresh_token: s.refresh_token }),
    })
      .then(async (res) => {
        if (!res.ok) {
          session.clear();
          return false;
        }
        const data = await res.json();
        session.set({ user: data.user, access_token: data.access_token, refresh_token: data.refresh_token });
        return true;
      })
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

function buildUrl(path, query) {
  const url = new URL(BASE + path);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

/**
 * request('/products', { query: {page: 1} })
 * request('/admin/products', { method: 'POST', body: {...} })
 * request('/admin/products/1/images/real', { method: 'PUT', form: formData })
 */
export async function request(path, { method = 'GET', body, query, form, retry = true } = {}) {
  const headers = {};
  const s = session.get();
  if (s?.access_token) headers.authorization = `Bearer ${s.access_token}`;
  const cartToken = session.cartToken();
  if (cartToken) headers['x-cart-token'] = cartToken;
  if (body !== undefined) headers['content-type'] = 'application/json';

  let res;
  try {
    res = await fetch(buildUrl(path, query), { method, headers, body: form ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  } catch {
    throw new ApiError(0, { error: { message: 'تعذّر الاتصال بالخادم. تأكد من الإنترنت وجرّب مرة ثانية' } });
  }

  const newCartToken = res.headers.get('x-cart-token');
  if (newCartToken) session.setCartToken(newCartToken);

  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (res.status === 401 && retry && s?.refresh_token && data?.error?.code === 'TOKEN_EXPIRED') {
    if (await refreshTokens()) return request(path, { method, body, query, form, retry: false });
  }
  if (res.status === 401 && s && ['ACCOUNT_DISABLED', 'INVALID_TOKEN'].includes(data?.error?.code)) session.clear();
  if (!res.ok) throw new ApiError(res.status, data);
  if (data?.cart_token) session.setCartToken(data.cart_token);
  return data;
}

export const api = {
  get: (path, query) => request(path, { query }),
  post: (path, body) => request(path, { method: 'POST', body: body ?? {} }),
  patch: (path, body) => request(path, { method: 'PATCH', body: body ?? {} }),
  put: (path, body) => request(path, { method: 'PUT', body: body ?? {} }),
  del: (path) => request(path, { method: 'DELETE' }),
  upload: (path, file, method = 'PUT') => {
    const form = new FormData();
    form.append('image', file);
    return request(path, { method, form });
  },
};

/** Absolute URL for images stored locally by the API (development). */
export function imageUrl(url) {
  if (!url) return null;
  return url.startsWith('/') ? API_ORIGIN + url : url;
}
