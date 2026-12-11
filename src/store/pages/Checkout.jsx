import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { Link, navigate } from '../../lib/router.jsx';
import { useAuth, useCart, usePrice, useSettings } from '../../lib/store.jsx';
import { GOVERNORATES, num } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Button, Empty, Field, Input, Select, Spinner, Textarea, useToast } from '../../components/ui.jsx';
import { CartLines, CartTotals } from '../CartDrawer.jsx';

export function CartPage() {
  const { t } = useI18n();
  const { cart } = useCart();
  if (!cart) return <div className="container section center"><Spinner size={28} /></div>;
  return (
    <div className="container cart-page">
      <header className="page-head">
        <h1>{t('cart')}</h1>
      </header>
      {cart.items.length === 0 ? (
        <Empty icon="bag" title={t('cartEmpty')} text={t('cartEmptyText')} action={<Link to="/shop" className="btn btn-primary btn-md"><span>{t('shopNow')}</span></Link>} />
      ) : (
        <div className="checkout-layout">
          <div className="card">
            <CartLines />
          </div>
          <aside className="card checkout-summary">
            <CartTotals />
            {cart.has_unavailable_items && <p className="form-note is-warn">{t('fixCart')}</p>}
            <Button block size="lg" disabled={cart.has_unavailable_items} onClick={() => navigate('/checkout')}>
              {t('checkout')}
            </Button>
            <Link to="/shop" className="text-link center-block">{t('continueShopping')}</Link>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function Checkout() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { cart, reset, refresh } = useCart();
  const { toast } = useToast();
  const price = usePrice();
  const [form, setForm] = useState({ customer_name: user?.name || '', phone: user?.phone || '', governorate: 'حمص', address: '', notes: '' });
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!cart) return <div className="container section center"><Spinner size={28} /></div>;
  if (!cart.items.length) {
    return (
      <div className="container section">
        <Empty icon="bag" title={t('cartEmpty')} text={t('cartEmptyText')} action={<Link to="/shop" className="btn btn-primary btn-md"><span>{t('shopNow')}</span></Link>} />
      </div>
    );
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.customer_name.trim()) errs.customer_name = 'حقل مطلوب';
    if (!/^[+0-9\s-]{6,20}$/.test(form.phone.trim())) errs.phone = 'رقم موبايل غير صالح';
    if (!form.address.trim()) errs.address = 'حقل مطلوب';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      const res = await api.post('/cart/checkout', { ...form, phone: form.phone.trim() });
      reset();
      navigate(`/order/${res.order.number}`, { state: { order: res.order, customer: { ...form, phone: form.phone.trim() } } });
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err.details && typeof err.details === 'object' && !err.details.items) setErrors(err.details);
      toast(err.message, 'error');
      refresh();
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="container checkout-page">
      <header className="page-head">
        <span className="kicker">{t('checkout')}</span>
        <h1>{t('yourInfo')}</h1>
      </header>
      <form className="checkout-layout" onSubmit={submit} noValidate>
        <div className="card checkout-form">
          <div className="form-grid">
            <Field label={t('name')} error={errors.customer_name} required>
              <Input value={form.customer_name} onChange={set('customer_name')} autoComplete="name" />
            </Field>
            <Field label={t('phone')} error={errors.phone} required>
              <Input value={form.phone} onChange={set('phone')} inputMode="tel" dir="ltr" placeholder="09xx xxx xxx" autoComplete="tel" />
            </Field>
            <Field label={t('governorate')}>
              <Select value={form.governorate} onChange={set('governorate')}>
                {GOVERNORATES.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </Select>
            </Field>
            <Field label={t('address')} error={errors.address} required className="span-2">
              <Textarea rows={2} value={form.address} onChange={set('address')} placeholder="الحي، الشارع، أقرب نقطة دالة" />
            </Field>
            <Field label={t('notes')} className="span-2">
              <Textarea rows={2} value={form.notes} onChange={set('notes')} />
            </Field>
          </div>
          <div className="cod-note">
            <Icon name="cash" size={22} />
            <p>{t('payOnDelivery')}</p>
          </div>
        </div>

        <aside className="card checkout-summary">
          <h3>{t('orderSummary')}</h3>
          <ul className="summary-lines">
            {cart.items.map((it) => (
              <li key={it.id}>
                <span>
                  {it.name} <em>· {it.size} × {it.quantity}</em>
                </span>
                <strong>{price(it.line_total, null)}</strong>
              </li>
            ))}
          </ul>
          <CartTotals />
          {cart.has_unavailable_items && <p className="form-note is-warn">{t('fixCart')}</p>}
          <Button block size="lg" type="submit" loading={sending} disabled={cart.has_unavailable_items}>
            {t('placeOrder')}
          </Button>
          <Link to="/cart" className="text-link center-block">
            {t('cart')}
          </Link>
        </aside>
      </form>
    </div>
  );
}

/** wa.me needs the number in international form without + or leading zeros (09xx → 9639xx). */
function waNumber(raw) {
  let n = String(raw || '').replace(/[^0-9]/g, '');
  if (n.startsWith('00')) n = n.slice(2);
  else if (n.startsWith('0')) n = `963${n.slice(1)}`;
  return n;
}

/** The WhatsApp message with everything the customer entered. */
function orderMessage({ number, order, customer, lang }) {
  const ar = lang !== 'en';
  const cur = ar ? 'ل.س' : 'SYP';
  const lines = [];
  lines.push(ar ? `مرحبا صاد 👋\nبدي أكّد طلبي رقم #${number}` : `Hello SAAD 👋\nI'd like to confirm my order #${number}`);
  if (order?.items?.length) {
    lines.push('', ar ? '🛍️ الطلب:' : '🛍️ Order:');
    for (const it of order.items) {
      lines.push(`• ${it.name} — ${ar ? 'مقاس' : 'size'} ${it.size} × ${it.quantity} = ${num(it.line_total)} ${cur}`);
    }
    lines.push('', `${ar ? '💰 المجموع' : '💰 Total'}: ${num(order.subtotal)} ${cur}`);
  }
  if (customer) {
    lines.push('');
    if (customer.customer_name) lines.push(`${ar ? '👤 الاسم' : '👤 Name'}: ${customer.customer_name}`);
    if (customer.phone) lines.push(`${ar ? '📞 الموبايل' : '📞 Phone'}: ${customer.phone}`);
    const place = [customer.governorate, customer.address].filter(Boolean).join(' — ');
    if (place) lines.push(`${ar ? '📍 العنوان' : '📍 Address'}: ${place}`);
    if (customer.notes) lines.push(`${ar ? '📝 ملاحظات' : '📝 Notes'}: ${customer.notes}`);
  }
  lines.push('', ar ? 'الدفع عند الاستلام 🙏' : 'Cash on delivery 🙏');
  return lines.join('\n');
}

export function OrderSuccess({ number }) {
  const { t, lang } = useI18n();
  const { settings } = useSettings();
  const state = window.history.state || {};
  const order = state.order;
  const price = usePrice();
  const wa = waNumber(settings?.whatsapp);
  const waLink = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(orderMessage({ number, order, customer: state.customer, lang }))}` : null;
  return (
    <div className="container success-page">
      <div className="success-card">
        <div className="success-icon">
          <Icon name="check" size={34} stroke={2.2} />
        </div>
        <h1>{t('orderSent')}</h1>
        <p className="muted">{t('orderSentText')}</p>
        <div className="order-number">
          <span>{t('orderNumber')}</span>
          <strong>#{number}</strong>
        </div>
        {order && (
          <ul className="summary-lines">
            {order.items.map((it, i) => (
              <li key={i}>
                <span>
                  {it.name} <em>· {it.size} × {it.quantity}</em>
                </span>
                <strong>{price(it.line_total, null)}</strong>
              </li>
            ))}
            <li className="is-total">
              <span>{t('subtotal')}</span>
              <strong>{price(order.subtotal, null)}</strong>
            </li>
          </ul>
        )}
        {waLink && (
          <div className="wa-confirm">
            <p>{t('whatsappConfirmText')}</p>
            <a className="btn btn-whatsapp btn-lg" href={waLink} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={20} />
              <span>{t('whatsappConfirm')}</span>
            </a>
          </div>
        )}
        <div className="success-actions">
          <Link to="/shop" className="btn btn-secondary btn-md">
            <span>{t('continueShopping')}</span>
          </Link>
          <Link to={`/reviews?order=${number}#write`} className="btn btn-ghost btn-md">
            <Icon name="star" size={18} />
            <span>{t('rateExperience')}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
