import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './Icons.jsx';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

/* ---------------- Buttons ---------------- */
export function Button({ variant = 'primary', size = 'md', icon, iconEnd, loading, block, className, children, ...rest }) {
  return (
    <button className={cx('btn', `btn-${variant}`, `btn-${size}`, block && 'btn-block', loading && 'is-loading', className)} disabled={loading || rest.disabled} {...rest}>
      {loading ? <Spinner size={16} /> : icon && <Icon name={icon} size={size === 'sm' ? 16 : 18} />}
      {children && <span>{children}</span>}
      {iconEnd && !loading && <Icon name={iconEnd} size={size === 'sm' ? 16 : 18} />}
    </button>
  );
}

export function IconButton({ icon, label, size = 20, className, badge, ...rest }) {
  return (
    <button className={cx('icon-btn', className)} aria-label={label} title={label} {...rest}>
      <Icon name={icon} size={size} />
      {badge ? <span className="icon-btn-badge">{badge}</span> : null}
    </button>
  );
}

/* ---------------- Form fields ---------------- */
export function Field({ label, error, hint, children, className, required }) {
  return (
    <label className={cx('field', error && 'has-error', className)}>
      {label && (
        <span className="field-label">
          {label}
          {required && <span className="field-req">*</span>}
        </span>
      )}
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

export const Input = ({ className, ...p }) => <input className={cx('input', className)} {...p} />;
export const Textarea = ({ className, ...p }) => <textarea className={cx('input textarea', className)} {...p} />;
export function Select({ className, children, ...p }) {
  return (
    <div className={cx('select-wrap', className)}>
      <select className="input select" {...p}>
        {children}
      </select>
      <Icon name="chevronDown" size={16} className="select-caret" />
    </div>
  );
}

export function Checkbox({ checked, onChange, label, className }) {
  return (
    <label className={cx('checkbox', className)}>
      <input type="checkbox" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="checkbox-box">
        <Icon name="check" size={14} stroke={2.4} />
      </span>
      {label && <span>{label}</span>}
    </label>
  );
}

export function Switch({ checked, onChange, label, disabled }) {
  return (
    <label className={cx('switch', disabled && 'is-disabled')}>
      <input type="checkbox" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch-track">
        <span className="switch-thumb" />
      </span>
      {label && <span>{label}</span>}
    </label>
  );
}

/* ---------------- Feedback ---------------- */
export const Spinner = ({ size = 20 }) => <span className="spinner" style={{ width: size, height: size }} />;

export function Badge({ tone = 'neutral', children, className, dot }) {
  return (
    <span className={cx('badge', `badge-${tone}`, className)}>
      {dot && <span className="badge-dot" />}
      {children}
    </span>
  );
}

export function Empty({ icon = 'box', title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name={icon} size={28} />
      </div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, retryLabel = 'إعادة المحاولة' }) {
  return (
    <div className="empty is-error">
      <div className="empty-icon">
        <Icon name="alert" size={28} />
      </div>
      <h3>{error?.message || 'صار خطأ'}</h3>
      {onRetry && (
        <Button variant="secondary" icon="refresh" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

export const Skeleton = ({ className, style }) => <div className={cx('skeleton', className)} style={style} />;

export function Pagination({ meta, onChange }) {
  if (!meta || meta.total_pages <= 1) return null;
  const { page, total_pages } = meta;
  const pages = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(total_pages, page + 2); p++) pages.push(p);
  return (
    <nav className="pagination" aria-label="pages">
      <IconButton icon="chevronRight" label="السابق" disabled={page <= 1} onClick={() => onChange(page - 1)} className="flip-rtl" />
      {pages[0] > 1 && (
        <>
          <button className="page-btn" onClick={() => onChange(1)}>1</button>
          {pages[0] > 2 && <span className="page-gap">…</span>}
        </>
      )}
      {pages.map((p) => (
        <button key={p} className={cx('page-btn', p === page && 'is-active')} onClick={() => onChange(p)}>
          {p}
        </button>
      ))}
      {pages.at(-1) < total_pages && (
        <>
          {pages.at(-1) < total_pages - 1 && <span className="page-gap">…</span>}
          <button className="page-btn" onClick={() => onChange(total_pages)}>{total_pages}</button>
        </>
      )}
      <IconButton icon="chevronLeft" label="التالي" disabled={page >= total_pages} onClick={() => onChange(page + 1)} className="flip-rtl" />
    </nav>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cx('tabs', className)} role="tablist">
      {tabs.map((t) => (
        <button key={t.value} role="tab" aria-selected={value === t.value} className={cx('tab', value === t.value && 'is-active')} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Overlays ---------------- */
function useLockScroll(active) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

function useEscape(active, onClose) {
  useEffect(() => {
    if (!active) return;
    const h = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [active, onClose]);
}

export function Modal({ open, onClose, title, children, footer, size = 'md' }) {
  useLockScroll(open);
  useEscape(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={cx('modal', `modal-${size}`)} role="dialog" aria-modal="true">
        <header className="modal-head">
          <h3>{title}</h3>
          <IconButton icon="close" label="إغلاق" onClick={onClose} />
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function Drawer({ open, onClose, title, children, footer, side = 'end', width = 440, className }) {
  useLockScroll(open);
  useEscape(open, onClose);
  return createPortal(
    <div className={cx('drawer-root', open && 'is-open')} aria-hidden={!open}>
      <div className="drawer-backdrop" onClick={onClose} />
      <aside className={cx('drawer', `drawer-${side}`, className)} style={{ width }} role="dialog" aria-modal="true">
        <header className="drawer-head">
          <h3>{title}</h3>
          <IconButton icon="close" label="إغلاق" onClick={onClose} />
        </header>
        <div className="drawer-body">{open && children}</div>
        {footer && open && <footer className="drawer-foot">{footer}</footer>}
      </aside>
    </div>,
    document.body,
  );
}

/* ---------------- Toasts & confirm ---------------- */
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const id = useRef(0);
  const push = useCallback((message, tone = 'success') => {
    const t = { id: ++id.current, message, tone };
    setToasts((list) => [...list, t]);
    setTimeout(() => setToasts((list) => list.filter((x) => x.id !== t.id)), 3800);
  }, []);
  const [confirmState, setConfirmState] = useState(null);
  const confirm = useCallback(
    (opts) =>
      new Promise((resolve) => {
        setConfirmState({ ...opts, resolve });
      }),
    [],
  );
  const close = (v) => {
    confirmState?.resolve(v);
    setConfirmState(null);
  };
  return (
    <ToastContext.Provider value={{ toast: push, confirm }}>
      {children}
      {createPortal(
        <div className="toasts">
          {toasts.map((t) => (
            <div key={t.id} className={cx('toast', `toast-${t.tone}`)}>
              <Icon name={t.tone === 'error' ? 'alert' : 'check'} size={18} />
              <span>{t.message}</span>
            </div>
          ))}
        </div>,
        document.body,
      )}
      <Modal
        open={!!confirmState}
        onClose={() => close(false)}
        title={confirmState?.title || 'تأكيد'}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => close(false)}>
              {confirmState?.cancelLabel || 'إلغاء'}
            </Button>
            <Button variant={confirmState?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>
              {confirmState?.confirmLabel || 'تأكيد'}
            </Button>
          </>
        }
      >
        <p className="confirm-text">{confirmState?.message}</p>
      </Modal>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ---------------- Data hook ---------------- */
/** Runs an async loader when deps change. Returns { data, error, loading, reload, setData }. */
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    loader()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState((s) => ({ data: s.data, error, loading: false })));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return {
    ...state,
    reload: () => setTick((t) => t + 1),
    setData: (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })),
  };
}

/** Debounced value (for search boxes). */
export function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
