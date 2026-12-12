import { useEffect, useState } from 'react';
import { Link, navigate, useLocation } from '../lib/router.jsx';
import { useAuth } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { Icon } from '../components/Icons.jsx';
import { LogoLockup, LogoMark } from '../components/Logo.jsx';
import { IconButton, cx } from '../components/ui.jsx';

const NAV = [
  { group: 'عام', items: [{ to: '/admin', label: 'الرئيسية', icon: 'dashboard', exact: true }, { to: '/admin/reports', label: 'التقارير', icon: 'chart' }] },
  {
    group: 'المتجر',
    items: [
      { to: '/admin/orders', label: 'الطلبات الواردة', icon: 'inbox', badge: 'orders' },
      { to: '/admin/products', label: 'المنتجات', icon: 'box' },
      { to: '/admin/categories', label: 'الفئات', icon: 'tag' },
      { to: '/admin/reviews', label: 'آراء العملاء', icon: 'star', badge: 'reviews' },
    ],
  },
  {
    group: 'الحسابات',
    items: [
      { to: '/admin/sales', label: 'المبيعات', icon: 'receipt' },
      { to: '/admin/returns', label: 'المرتجعات والمعطوب', icon: 'swap', badge: 'damaged' },
      { to: '/admin/purchases', label: 'المشتريات', icon: 'download' },
    ],
  },
  {
    group: 'الإدارة',
    items: [
      { to: '/admin/users', label: 'المستخدمين', icon: 'users' },
      { to: '/admin/activity', label: 'سجل النشاطات', icon: 'activity' },
      { to: '/admin/settings', label: 'الإعدادات', icon: 'settings' },
    ],
  },
];

export function AdminLayout({ children }) {
  const { user, isAdmin, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [newOrders, setNewOrders] = useState(0);
  const [pendingReviews, setPendingReviews] = useState(0);
  const [pendingDamaged, setPendingDamaged] = useState(0);

  useEffect(() => {
    if (!user) navigate(`/login?next=${encodeURIComponent(pathname)}`, { replace: true });
  }, [user, pathname]);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!isAdmin) return;
    const load = () => {
      api.get('/admin/order-requests', { status: 'new', limit: 1 }).then((r) => setNewOrders(r.counts.new)).catch(() => {});
      api.get('/admin/reviews', { status: 'pending', limit: 1 }).then((r) => setPendingReviews(r.counts.pending)).catch(() => {});
      api.get('/admin/damaged', { status: 'pending', limit: 1 }).then((r) => setPendingDamaged(r.summary.pending.units)).catch(() => {});
    };
    load();
    const id = setInterval(load, 60_000);
    return () => clearInterval(id);
  }, [isAdmin, pathname]);

  if (!user) return null;
  if (!isAdmin) {
    return (
      <div className="admin-denied">
        <LogoMark height={36} />
        <h2>هالصفحة للإدارة فقط</h2>
        <Link to="/" className="btn btn-primary btn-md">
          <span>رجوع للمتجر</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="admin" dir="rtl">
      <aside className={cx('admin-sidebar', open && 'is-open')}>
        <div className="admin-brand">
          <LogoLockup height={30} />
          <span className="admin-brand-tag">لوحة التحكم</span>
        </div>
        <nav className="admin-nav">
          {NAV.map((g) => (
            <div key={g.group} className="admin-nav-group">
              <span className="admin-nav-title">{g.group}</span>
              {g.items.map((it) => (
                <Link key={it.to} to={it.to} exact={it.exact} className="admin-nav-link" activeClassName="is-active">
                  <Icon name={it.icon} size={19} />
                  <span>{it.label}</span>
                  {it.badge === 'orders' && newOrders > 0 && <span className="admin-nav-badge">{newOrders}</span>}
                  {it.badge === 'reviews' && pendingReviews > 0 && <span className="admin-nav-badge">{pendingReviews}</span>}
                  {it.badge === 'damaged' && pendingDamaged > 0 && <span className="admin-nav-badge is-warn" title="قطع معطوبة على جنب">{pendingDamaged}</span>}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="admin-user">
          <div className="admin-avatar">{user.name?.[0] || 'A'}</div>
          <div className="admin-user-info">
            <strong>{user.name}</strong>
            <span dir="ltr">{user.email}</span>
          </div>
          <IconButton icon="logout" label="تسجيل الخروج" onClick={() => logout().then(() => navigate('/login'))} />
        </div>
      </aside>
      <div className="admin-backdrop" onClick={() => setOpen(false)} />
      <div className="admin-main">
        <header className="admin-topbar">
          <IconButton icon="menu" label="القائمة" className="admin-menu-btn" onClick={() => setOpen(true)} />
          <div className="admin-topbar-brand">
            <LogoMark height={18} />
          </div>
          <div className="admin-topbar-actions">
            <a href="/" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
              <Icon name="globe" size={16} />
              <span>عرض المتجر</span>
            </a>
          </div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="admin-page-head">
      <div>
        {back && (
          <Link to={back} className="back-link">
            <Icon name="arrowRight" size={16} /> رجوع
          </Link>
        )}
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </div>
  );
}

export function StatCard({ label, value, sub, icon, tone = 'default', change, children }) {
  return (
    <div className={cx('stat-card', `tone-${tone}`)}>
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        {icon && (
          <span className="stat-icon">
            <Icon name={icon} size={18} />
          </span>
        )}
      </div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        {change !== undefined && change !== null && (
          <span className={cx('stat-change', change >= 0 ? 'is-up' : 'is-down')}>
            <Icon name={change >= 0 ? 'chevronUp' : 'chevronDown'} size={14} />
            {Math.abs(change)}%
          </span>
        )}
        {sub && <span className="stat-sub">{sub}</span>}
        {children}
      </div>
    </div>
  );
}
