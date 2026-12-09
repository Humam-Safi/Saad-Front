import { useState } from 'react';
import { useI18n } from '../../lib/i18n.jsx';
import { Link, navigate } from '../../lib/router.jsx';
import { useAuth } from '../../lib/store.jsx';
import { LogoLockup } from '../../components/Logo.jsx';
import { Button, Field, Input, IconButton } from '../../components/ui.jsx';

function PasswordInput(props) {
  const [show, setShow] = useState(false);
  return (
    <div className="input-with-btn">
      <Input type={show ? 'text' : 'password'} dir="ltr" {...props} />
      <IconButton type="button" icon={show ? 'eyeOff' : 'eye'} label="show" size={18} onClick={() => setShow((v) => !v)} />
    </div>
  );
}

export default function AuthPage({ mode = 'login' }) {
  const { t } = useI18n();
  const { login, register } = useAuth();
  const isLogin = mode === 'login';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const next = new URLSearchParams(window.location.search).get('next');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setMessage('');
    try {
      const user = isLogin
        ? await login(form.email, form.password)
        : await register({ name: form.name, email: form.email, password: form.password, phone: form.phone || undefined });
      navigate(next || (user.role === 'admin' ? '/admin' : '/account'), { replace: true });
    } catch (err) {
      if (err.details && typeof err.details === 'object') setErrors(err.details);
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-side">
        <LogoLockup height={64} />
        <p>{t('footerText')}</p>
      </div>
      <div className="auth-main">
        <form className="auth-card" onSubmit={submit}>
          <h1>{isLogin ? t('welcomeBack') : t('joinSaad')}</h1>
          <p className="muted">{t('authNote')}</p>
          {message && <div className="alert alert-error">{message}</div>}
          {!isLogin && (
            <Field label={t('name')} error={errors.name} required>
              <Input value={form.name} onChange={set('name')} autoComplete="name" />
            </Field>
          )}
          <Field label={t('email')} error={errors.email} required>
            <Input type="email" dir="ltr" value={form.email} onChange={set('email')} autoComplete="email" />
          </Field>
          {!isLogin && (
            <Field label={t('phone')} error={errors.phone}>
              <Input dir="ltr" inputMode="tel" value={form.phone} onChange={set('phone')} autoComplete="tel" />
            </Field>
          )}
          <Field label={t('password')} error={errors.password} hint={!isLogin ? '8 محارف على الأقل' : undefined} required>
            <PasswordInput value={form.password} onChange={set('password')} autoComplete={isLogin ? 'current-password' : 'new-password'} />
          </Field>
          <Button block size="lg" type="submit" loading={loading}>
            {isLogin ? t('login') : t('createAccount')}
          </Button>
          <p className="auth-switch">
            {isLogin ? t('noAccount') : t('haveAccount')}{' '}
            <Link to={isLogin ? '/register' : '/login'}>{isLogin ? t('register') : t('login')}</Link>
          </p>
        </form>
      </div>
    </div>
  );
}

export { PasswordInput };
