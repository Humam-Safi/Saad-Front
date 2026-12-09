// Tiny router built on the History API (no extra dependency).
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const RouterContext = createContext(null);

export function navigate(to, { replace = false, state } = {}) {
  if (replace) window.history.replaceState(state ?? null, '', to);
  else window.history.pushState(state ?? null, '', to);
  window.dispatchEvent(new Event('saad:navigate'));
}

function currentLocation() {
  return { pathname: window.location.pathname, search: window.location.search, state: window.history.state };
}

export function RouterProvider({ children }) {
  const [location, setLocation] = useState(currentLocation);
  useEffect(() => {
    const update = () => setLocation(currentLocation());
    window.addEventListener('popstate', update);
    window.addEventListener('saad:navigate', update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener('saad:navigate', update);
    };
  }, []);
  return <RouterContext.Provider value={location}>{children}</RouterContext.Provider>;
}

export const useLocation = () => useContext(RouterContext);

/** Matches "/product/:slug" style patterns. Returns params or null. */
export function matchPath(pattern, pathname) {
  const p = pattern.split('/').filter(Boolean);
  const u = pathname.replace(/\/+$/, '').split('/').filter(Boolean);
  if (p.length !== u.length) return null;
  const params = {};
  for (let i = 0; i < p.length; i++) {
    if (p[i].startsWith(':')) params[p[i].slice(1)] = decodeURIComponent(u[i]);
    else if (p[i] !== u[i]) return null;
  }
  return params;
}

/** Renders the first matching route. routes: [{ path, element: (params) => jsx }] */
export function Routes({ routes, fallback }) {
  const { pathname } = useLocation();
  for (const r of routes) {
    const params = matchPath(r.path, pathname);
    if (params) return r.element(params);
  }
  return fallback ?? null;
}

export function Link({ to, children, onClick, replace, className, activeClassName, exact, ...rest }) {
  const { pathname } = useLocation();
  const path = to.split('?')[0];
  const active = exact ? pathname === path : pathname === path || (path !== '/' && pathname.startsWith(path + '/'));
  return (
    <a
      href={to}
      className={[className, active && activeClassName].filter(Boolean).join(' ') || undefined}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || rest.target) return;
        e.preventDefault();
        navigate(to, { replace });
        window.scrollTo({ top: 0 });
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

/** Query string as an object + a setter that updates the URL. */
export function useQuery() {
  const { search } = useLocation();
  const query = useMemo(() => Object.fromEntries(new URLSearchParams(search)), [search]);
  const setQuery = useCallback((patch, { replace = true } = {}) => {
    const next = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === null || v === '' || v === false) next.delete(k);
      else next.set(k, String(v));
    }
    const qs = next.toString();
    navigate(window.location.pathname + (qs ? `?${qs}` : ''), { replace });
  }, []);
  return [query, setQuery];
}
