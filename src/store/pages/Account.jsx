import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { navigate, useQuery, Link } from '../../lib/router.jsx';
import { useAuth, usePrice } from '../../lib/store.jsx';
import { date } from '../../lib/format.js';
import { Badge, Button, Empty, ErrorState, Field, Input, Pagination, Spinner, Tabs, useAsync, useToast } from '../../components/ui.jsx';
import { PasswordInput } from './Auth.jsx';

const STATUS_TONE = { new: 'warn', contacted: 'info', converted: 'success', cancelled: 'neutral' };

function Orders() {
  const { t, lang } = useI18n();
  const price = usePrice();
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAsync(() => api.get('/me/orders', { page, limit: 10 }), [page]);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <div className="center section"><Spinner /></div>;
  if (!data.data.length) return <Empty icon="inbox" title={t('noOrders')} action={<Link to="/shop" className="btn btn-primary btn-md"><span>{t('shopNow')}</span></Link>} />;
  return (
    <div className="orders-list">
      {data.data.map((o) => (
        <article key={o.id} className="order-card">
          <header>
            <div>
              <strong>#{o.number}</strong>
              <span className="muted">{date(o.created_at, true, lang)}</span>
            </div>
            <Badge tone={STATUS_TONE[o.status]} dot>
              {o.status_label}
            </Badge>
          </header>
          <ul>
            {o.items.map((it, i) => (
              <li key={i}>
                <span>
                  {it.product_name} <em>· {it.size} × {it.quantity}</em>
                </span>
                <span>{price(it.line_total, null)}</span>
              </li>
            ))}
          </ul>
          <footer>
            <span>{t('subtotal')}</span>
            <strong>{price(o.subtotal, null)}</strong>
          </footer>
        </article>
      ))}
      <Pagination meta={data.meta} onChange={setPage} />
    </div>
  );
}

function Profile() {
  const { t } = useI18n();
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [pw, setPw] = useState({ current_password: '', new_password: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState('');

  const save = async (e) => {
    e.preventDefault();
    setSaving('profile');
    try {
      const res = await api.patch('/me', { name: form.name, phone: form.phone || null });
      updateUser(res.user);
      toast(t('saved'));
    } catch (err) {
      setErrors(err.details || {});
      toast(err.message, 'error');
    } finally {
      setSaving('');
    }
  };
  const changePw = async (e) => {
    e.preventDefault();
    setSaving('pw');
    try {
      const res = await api.post('/me/password', pw);
      setPw({ current_password: '', new_password: '' });
      toast(res.message);
    } catch (err) {
      setErrors(err.details || {});
      toast(err.message, 'error');
    } finally {
      setSaving('');
    }
  };
  return (
    <div className="profile-grid">
      <form className="card" onSubmit={save}>
        <h3>{t('profile')}</h3>
        <Field label={t('email')}>
          <Input value={user.email} disabled dir="ltr" />
        </Field>
        <Field label={t('name')} error={errors.name}>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label={t('phone')} error={errors.phone}>
          <Input value={form.phone} dir="ltr" onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </Field>
        <Button type="submit" loading={saving === 'profile'}>
          {t('saveChanges')}
        </Button>
      </form>
      <form className="card" onSubmit={changePw}>
        <h3>{t('changePassword')}</h3>
        <Field label={t('currentPassword')} error={errors.current_password}>
          <PasswordInput value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} autoComplete="current-password" />
        </Field>
        <Field label={t('newPassword')} error={errors.new_password} hint="8 محارف على الأقل">
          <PasswordInput value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} autoComplete="new-password" />
        </Field>
        <Button type="submit" variant="secondary" loading={saving === 'pw'}>
          {t('changePassword')}
        </Button>
      </form>
    </div>
  );
}

export default function Account() {
  const { t } = useI18n();
  const { user, logout } = useAuth();
  const [query, setQuery] = useQuery();
  const tab = query.tab || 'orders';
  useEffect(() => {
    if (!user) navigate('/login?next=/account', { replace: true });
  }, [user]);
  if (!user) return null;
  return (
    <div className="container account-page">
      <header className="page-head account-head">
        <div>
          <span className="kicker">{t('account')}</span>
          <h1>{user.name}</h1>
          <p className="muted" dir="ltr">{user.email}</p>
        </div>
        <Button variant="ghost" icon="logout" onClick={() => logout().then(() => navigate('/'))}>
          {t('logout')}
        </Button>
      </header>
      <Tabs
        value={tab}
        onChange={(v) => setQuery({ tab: v === 'orders' ? undefined : v })}
        tabs={[
          { value: 'orders', label: t('myOrders') },
          { value: 'profile', label: t('profile') },
        ]}
      />
      <div className="account-body">{tab === 'orders' ? <Orders /> : <Profile />}</div>
    </div>
  );
}
