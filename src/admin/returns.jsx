import { useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { date } from '../lib/format.js';
import { Icon } from '../components/Icons.jsx';
import { Badge, Button, Field, Input, Modal, Select, Textarea, useToast, cx } from '../components/ui.jsx';
import { MoneyInput, useUsd } from '../components/MoneyInput.jsx';
import { ProductPicker, Thumb } from './shared.jsx';

export const CONDITION = {
  restock: { label: 'رجع للمخزن', tone: 'success', icon: 'refresh' },
  damaged: { label: 'معطوب', tone: 'danger', icon: 'alert' },
};
export const DAMAGED_STATUS = {
  pending: { label: 'على جنب', tone: 'warn' },
  repaired: { label: 'تصلّح ورجع للمخزن', tone: 'success' },
  disposed: { label: 'تالف', tone: 'neutral' },
};
export const RETURN_REASONS = ['المقاس ما ناسب', 'اللون مو متل الصورة', 'فيها عيب خياطة', 'وصلت متضررة', 'الزبون غيّر رأيه'];

const round = (n) => Math.round(n);

/**
 * المرتجع: choose how many pieces of each line come back and whether each goes back to stock or is damaged.
 * The refund defaults to what the customer paid for those pieces (the sale discount shared proportionally).
 */
export function ReturnModal({ sale, onClose, onDone }) {
  const { toast } = useToast();
  const { usd } = useUsd();
  const returnable = sale.items.filter((i) => i.returnable_quantity > 0);
  // one row per sale line: how many back to stock, how many damaged
  const [rows, setRows] = useState(() => Object.fromEntries(returnable.map((i) => [i.id, { restock: 0, damaged: 0 }])));
  const [reason, setReason] = useState('');
  const [customReason, setCustomReason] = useState(false);
  const [notes, setNotes] = useState('');
  const [refund, setRefund] = useState(null); // null = automatic
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const paidFactor = sale.subtotal > 0 ? sale.total_revenue / sale.subtotal : 0;
  const refundable = Math.max(0, sale.total_revenue - (sale.refunded_amount || 0));
  const autoRefund = useMemo(
    () => Math.min(refundable, round(returnable.reduce((n, i) => n + (rows[i.id].restock + rows[i.id].damaged) * i.unit_price * paidFactor, 0))),
    [rows, refundable], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const refundValue = refund ?? autoRefund;
  const pieces = Object.values(rows).reduce((n, r) => n + r.restock + r.damaged, 0);
  const damagedPieces = Object.values(rows).reduce((n, r) => n + r.damaged, 0);

  const setCount = (id, kind, value, max) => {
    setRows((all) => {
      const row = all[id];
      const other = kind === 'restock' ? row.damaged : row.restock;
      const v = Math.max(0, Math.min(Number(value) || 0, max - other));
      return { ...all, [id]: { ...row, [kind]: v } };
    });
  };
  const returnAll = () => setRows(Object.fromEntries(returnable.map((i) => [i.id, { restock: i.returnable_quantity, damaged: 0 }])));

  const submit = async () => {
    setError(null);
    const items = [];
    for (const i of returnable) {
      if (rows[i.id].restock) items.push({ sale_item_id: i.id, quantity: rows[i.id].restock, condition: 'restock' });
      if (rows[i.id].damaged) items.push({ sale_item_id: i.id, quantity: rows[i.id].damaged, condition: 'damaged' });
    }
    if (!items.length) return setError('حدد كم قطعة رجعت');
    setSaving(true);
    try {
      const res = await api.post(`/admin/sales/${sale.id}/returns`, { items, reason: reason.trim() || null, notes: notes || null, refund_amount: refundValue });
      toast(damagedPieces ? `انسجل المرتجع #${res.return.number}، والمعطوب انحط على جنب` : `انسجل المرتجع #${res.return.number} ورجعت القطع للمخزن`);
      onDone(res.sale);
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={`مرتجع على بيعة #${sale.number}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button icon="swap" loading={saving} onClick={submit} disabled={!pieces}>
            تسجيل المرتجع{pieces ? ` (${pieces} قطعة)` : ''}
          </Button>
        </>
      }
    >
      <div className="return-modal">
        <div className="return-legend">
          <span><Badge tone="success">رجع للمخزن</Badge> القطعة سليمة، بترجع للبيع</span>
          <span><Badge tone="danger">معطوب</Badge> بتنحط على جنب بقائمة المعطوب، وما بترجع للمخزن</span>
        </div>
        <div className="table-wrap">
          <table className="table return-table">
            <thead>
              <tr>
                <th>القطعة</th>
                <th>قابل للإرجاع</th>
                <th>رجع للمخزن</th>
                <th>معطوب</th>
              </tr>
            </thead>
            <tbody>
              {returnable.map((i) => (
                <tr key={i.id} className={cx(rows[i.id].restock + rows[i.id].damaged > 0 && 'is-picked')}>
                  <td>
                    <strong>{i.product_name}</strong>
                    <small className="cell-sub">
                      مقاس {i.size} · {usd(i.unit_price)}
                      {i.returned_quantity > 0 && ` · رجع منها ${i.returned_quantity} قبل`}
                    </small>
                  </td>
                  <td className="num">{i.returnable_quantity}</td>
                  <td>
                    <Stepper value={rows[i.id].restock} onChange={(v) => setCount(i.id, 'restock', v, i.returnable_quantity)} max={i.returnable_quantity - rows[i.id].damaged} tone="success" />
                  </td>
                  <td>
                    <Stepper value={rows[i.id].damaged} onChange={(v) => setCount(i.id, 'damaged', v, i.returnable_quantity)} max={i.returnable_quantity - rows[i.id].restock} tone="danger" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="text-link small" onClick={returnAll}>
          رجّع كل القطع للمخزن
        </button>

        <div className="form-grid">
          <Field label="السبب">
            <Select
              value={customReason ? '__other' : reason}
              onChange={(e) => {
                const v = e.target.value;
                setCustomReason(v === '__other');
                setReason(v === '__other' ? '' : v);
              }}
            >
              <option value="">— بدون —</option>
              {RETURN_REASONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
              <option value="__other">سبب تاني…</option>
            </Select>
            {customReason && <Input className="mt-8" autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="اكتب السبب" maxLength={500} />}
          </Field>
          <Field label="المبلغ المرجّع للزبون" hint={refund === null ? 'محسوب تلقائياً من السعر المدفوع (بعد الخصم)' : <button type="button" className="text-link" onClick={() => setRefund(null)}>رجّعه تلقائي ({usd(autoRefund)})</button>}>
            <MoneyInput value={refundValue} onChange={(v) => setRefund(v === '' ? 0 : Number(v))} />
          </Field>
          <Field label="ملاحظات" className="span-2">
            <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} placeholder="اختياري" />
          </Field>
        </div>

        {pieces > 0 && (
          <div className="return-summary">
            <div>
              <span>بيرجع للمخزن</span>
              <strong>{pieces - damagedPieces} قطعة</strong>
            </div>
            <div>
              <span>على جنب (معطوب)</span>
              <strong className={damagedPieces ? 'text-danger' : ''}>{damagedPieces} قطعة</strong>
            </div>
            <div>
              <span>المبلغ للزبون</span>
              <strong>{usd(refundValue)}</strong>
            </div>
          </div>
        )}
        {error && <p className="form-error">{error}</p>}
      </div>
    </Modal>
  );
}

function Stepper({ value, onChange, max, tone }) {
  return (
    <div className={cx('stepper', value > 0 && `is-${tone}`)}>
      <button type="button" onClick={() => onChange(value - 1)} disabled={value <= 0} aria-label="أقل">
        <Icon name="minus" size={14} />
      </button>
      <input type="number" min="0" max={max + value} value={value} onChange={(e) => onChange(e.target.value)} />
      <button type="button" onClick={() => onChange(value + 1)} disabled={max <= 0} aria-label="أكتر">
        <Icon name="plus" size={14} />
      </button>
    </div>
  );
}

/** Returns history inside the sale drawer. */
export function SaleReturns({ sale, onChanged }) {
  const { usd } = useUsd();
  const { toast, confirm } = useToast();
  if (!sale.returns?.length) return null;
  const voidReturn = async (r) => {
    if (!(await confirm({ title: `إلغاء المرتجع #${r.number}`, message: 'القطع اللي رجعت للمخزن رح تطلع منه من جديد، والمعطوب ينشال من القائمة. استعمله بس إذا المرتجع انسجل بالغلط.', confirmLabel: 'إلغاء المرتجع', danger: true }))) return;
    try {
      await api.post(`/admin/returns/${r.id}/void`);
      toast('انلغى المرتجع');
      onChanged();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  return (
    <section className="detail-block">
      <h4>المرتجعات</h4>
      <ul className="sale-returns">
        {sale.returns.map((r) => (
          <li key={r.id} className={cx(r.status === 'void' && 'is-void')}>
            <div className="sale-return-head">
              <strong>مرتجع #{r.number}</strong>
              <span className="muted small">{date(r.returned_at, true)}</span>
              {r.status === 'void' ? <Badge tone="neutral">ملغى</Badge> : <span className="text-sale">{usd(-r.refund_amount)}</span>}
            </div>
            <ul>
              {r.items.map((it) => (
                <li key={it.id}>
                  <span>
                    {it.product_name} · {it.size} × {it.quantity}
                  </span>
                  <Badge tone={CONDITION[it.condition].tone}>{CONDITION[it.condition].label}</Badge>
                </li>
              ))}
            </ul>
            {r.reason && <p className="muted small">السبب: {r.reason}</p>}
            {r.status === 'completed' && (
              <button type="button" className="text-link small text-danger" onClick={() => voidReturn(r)}>
                إلغاء هالمرتجع
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Take damaged pieces straight out of stock (found damaged in the store). */
export function DamageFromStockModal({ onClose, onDone }) {
  const { toast } = useToast();
  const [product, setProduct] = useState(null);
  const [size, setSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const stock = product?.sizes.find((s) => s.size === size)?.stock ?? 0;

  const pick = (p) => {
    setProduct(p);
    setSize(p.sizes.find((s) => s.stock > 0)?.size || p.sizes[0]?.size || '');
    setQuantity(1);
  };
  const submit = async () => {
    if (!product) return setErrors({ product: 'اختار المنتج' });
    setSaving(true);
    setErrors({});
    try {
      await api.post('/admin/damaged', { product_id: product.id, size, quantity: Number(quantity), reason: reason || null });
      toast('انشالت القطع من المخزن وانحطت على جنب');
      onDone();
    } catch (e) {
      if (e.details && typeof e.details === 'object') setErrors(e.details);
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="تسجيل معطوب من المخزن"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button icon="alert" loading={saving} onClick={submit} disabled={!product || !stock}>
            شيلها من المخزن
          </Button>
        </>
      }
    >
      <p className="muted small">لقطعة لقيتها معطوبة بالمخزن (مو مرتجع من زبون). بتنقص من المخزون وبتنحط بقائمة المعطوب، وتكلفتها بتنحسب خسارة لحد ما تتصلّح.</p>
      {product ? (
        <div className="picked-product">
          <Thumb product={product} size={40} />
          <strong>{product.name_ar}</strong>
          <button type="button" className="text-link small" onClick={() => setProduct(null)}>تغيير</button>
        </div>
      ) : (
        <Field label="المنتج" error={errors.product}>
          <ProductPicker onPick={pick} />
        </Field>
      )}
      {product && (
        <div className="form-grid">
          <Field label="المقاس" error={errors.size}>
            <Select value={size} onChange={(e) => setSize(e.target.value)}>
              {product.sizes.map((s) => (
                <option key={s.size} value={s.size}>
                  {s.size} (موجود {s.stock})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="الكمية" error={errors.quantity} hint={stock ? `الموجود ${stock}` : 'هالمقاس خالص'}>
            <Input type="number" min="1" max={stock} value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(stock || 1, Number(e.target.value) || 1)))} />
          </Field>
          <Field label="شو العطل؟" className="span-2">
            <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="مثلاً: بقعة، خيط مفلوت، سحّاب خربان" />
          </Field>
        </div>
      )}
    </Modal>
  );
}
