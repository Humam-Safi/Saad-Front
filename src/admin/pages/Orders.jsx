import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useQuery } from '../../lib/router.jsx';
import { date, relative, CHANNELS } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Badge, Button, Drawer, Empty, ErrorState, Field, Input, Modal, Pagination, Select, Skeleton, Tabs, Textarea, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';
import { DateRange, LineItems, ToolbarSearch } from '../shared.jsx';
import { MoneyInput, useUsd } from '../../components/MoneyInput.jsx';

export const ORDER_TONE = { new: 'warn', contacted: 'info', converted: 'success', cancelled: 'neutral' };
export const ORDER_LABEL = { new: 'جديد', contacted: 'تم التواصل', converted: 'تم البيع', cancelled: 'ملغي' };

function ConvertModal({ order, onClose, onDone }) {
  const { toast } = useToast();
  const { usd } = useUsd();
  const [lines, setLines] = useState([]);
  const [channel, setChannel] = useState('app');
  const [discount, setDiscount] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Load the full products so the editor knows sizes and stock.
    Promise.all(order.items.filter((i) => i.product_id).map((i) => api.get(`/admin/products/${i.product_id}`).then((r) => ({ item: i, product: r.product })).catch(() => null))).then((rows) =>
      setLines(rows.filter(Boolean).map(({ item, product }) => ({ product, size: item.size, quantity: item.quantity, unit_price: item.unit_price }))),
    );
  }, [order]);

  const total = lines.reduce((s, l) => s + (Number(l.unit_price) || 0) * l.quantity, 0) - (Number(discount) || 0);
  const submit = async () => {
    setSaving(true);
    try {
      const res = await api.post(`/admin/order-requests/${order.id}/convert`, {
        channel,
        discount_amount: discount ? Number(discount) : undefined,
        items: lines.map((l) => ({ product_id: l.product.id, size: l.size, quantity: l.quantity, unit_price: Number(l.unit_price) })),
      });
      toast(`انسجلت البيعة #${res.sale.number} ونقص المخزون`);
      onDone(res.order);
      onClose();
    } catch (e) {
      const items = e.details?.items;
      toast(items ? `${e.message}: ${items.map((x) => `${x.name} ${x.size} (متوفر ${x.available})`).join('، ')}` : e.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      size="lg"
      onClose={onClose}
      title={`تسجيل الطلب #${order.number} كبيعة`}
      footer={
        <>
          <span className="modal-total">
            المجموع: <strong>{usd(total)}</strong>
          </span>
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button icon="check" onClick={submit} loading={saving} disabled={!lines.length}>
            تأكيد البيعة
          </Button>
        </>
      }
    >
      <p className="muted small">عدّل الكميات أو الأسعار إذا اختلف شي عن الطلب الأصلي. القطع رح تنقص من المخزون.</p>
      <LineItems lines={lines} setLines={setLines} />
      <div className="form-grid">
        <Field label="القناة">
          <Select value={channel} onChange={(e) => setChannel(e.target.value)}>
            {Object.entries(CHANNELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </Select>
        </Field>
        <Field label="خصم على كامل البيعة">
          <MoneyInput value={discount} onChange={setDiscount} />
        </Field>
      </div>
    </Modal>
  );
}

function OrderDrawer({ id, onClose, onChanged }) {
  const { usd } = useUsd();
  const { toast, confirm } = useToast();
  const { data, error, reload, setData } = useAsync(() => (id ? api.get(`/admin/order-requests/${id}`) : Promise.resolve(null)), [id]);
  const [notes, setNotes] = useState('');
  const [converting, setConverting] = useState(false);
  const order = data?.order;
  useEffect(() => setNotes(order?.admin_notes || ''), [order?.id, order?.admin_notes]);

  const patch = async (body, msg) => {
    try {
      const res = await api.patch(`/admin/order-requests/${id}`, body);
      setData({ order: res.order });
      onChanged();
      if (msg) toast(msg);
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const remove = async () => {
    if (!(await confirm({ title: 'حذف الطلب', message: 'رح ينحذف الطلب نهائياً', confirmLabel: 'حذف', danger: true }))) return;
    try {
      await api.del(`/admin/order-requests/${id}`);
      onChanged();
      onClose();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const phone = order?.phone?.replace(/[^0-9+]/g, '');
  const waPhone = phone?.startsWith('0') ? `963${phone.slice(1)}` : phone?.replace('+', '');

  return (
    <Drawer open={!!id} onClose={onClose} width={520} title={order ? `طلب #${order.number}` : 'الطلب'}>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !order ? (
        <Skeleton style={{ height: 300 }} />
      ) : (
        <div className="order-detail">
          <div className="order-detail-status">
            <Badge tone={ORDER_TONE[order.status]} dot>{ORDER_LABEL[order.status]}</Badge>
            <span className="muted">{date(order.created_at, true)}</span>
          </div>

          <section className="detail-block">
            <h4>الزبون</h4>
            <p className="detail-name">{order.customer_name}</p>
            <div className="contact-actions">
              <a className="btn btn-secondary btn-sm" href={`tel:${phone}`}>
                <Icon name="phone" size={16} />
                <span dir="ltr">{order.phone}</span>
              </a>
              <a className="btn btn-secondary btn-sm" href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`مرحبا ${order.customer_name}، معك صاد بخصوص طلبك رقم ${order.number}`)}`} target="_blank" rel="noreferrer">
                <Icon name="whatsapp" size={16} />
                <span>واتساب</span>
              </a>
            </div>
            {(order.governorate || order.address) && (
              <p className="detail-line">
                <Icon name="pin" size={16} /> {[order.governorate, order.address].filter(Boolean).join(' — ')}
              </p>
            )}
            {order.notes && <p className="detail-note">“{order.notes}”</p>}
          </section>

          <section className="detail-block">
            <h4>القطع ({order.items_count})</h4>
            <ul className="detail-items">
              {order.items.map((it) => (
                <li key={it.id}>
                  <div>
                    <strong>{it.product_name}</strong>
                    <span className="muted">
                      {it.size} × {it.quantity} · {usd(it.unit_price)}
                    </span>
                  </div>
                  <div className="detail-item-end">
                    <span>{usd(it.line_total)}</span>
                    {order.status !== 'converted' && it.current_stock !== null && (
                      <small className={it.current_stock < it.quantity ? 'text-danger' : 'muted'}>المخزون: {it.current_stock}</small>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div className="detail-total">
              <span>المجموع</span>
              <strong>{usd(order.subtotal)}</strong>
            </div>
          </section>

          {order.status !== 'converted' ? (
            <section className="detail-block">
              <h4>الإجراءات</h4>
              <Button block icon="receipt" onClick={() => setConverting(true)}>
                تم البيع: سجّلها كبيعة
              </Button>
              <div className="detail-actions">
                {order.status !== 'contacted' && (
                  <Button variant="secondary" icon="phone" onClick={() => patch({ status: 'contacted' }, 'تم التحديث')}>
                    تم التواصل
                  </Button>
                )}
                {order.status !== 'cancelled' ? (
                  <Button variant="ghost" icon="ban" onClick={() => patch({ status: 'cancelled' }, 'انلغى الطلب')}>
                    إلغاء الطلب
                  </Button>
                ) : (
                  <Button variant="ghost" icon="refresh" onClick={() => patch({ status: 'new' }, 'رجع الطلب جديد')}>
                    إعادة فتح
                  </Button>
                )}
              </div>
            </section>
          ) : (
            <div className="alert alert-success">
              <Icon name="check" size={18} /> هالطلب مسجّل كبيعة. إذا بدك تلغيه، ألغِ البيعة من صفحة المبيعات.
            </div>
          )}

          <section className="detail-block">
            <h4>ملاحظات داخلية</h4>
            <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="مثلاً: بدو التوصيل بعد الساعة 5" />
            <div className="detail-actions">
              <Button size="sm" variant="secondary" disabled={notes === (order.admin_notes || '')} onClick={() => patch({ admin_notes: notes || null }, 'انحفظت الملاحظة')}>
                حفظ الملاحظة
              </Button>
              {order.status !== 'converted' && (
                <Button size="sm" variant="ghost" icon="trash" onClick={remove}>
                  حذف
                </Button>
              )}
            </div>
          </section>
          {converting && (
            <ConvertModal
              order={order}
              onClose={() => setConverting(false)}
              onDone={(o) => {
                setData({ order: o });
                onChanged();
              }}
            />
          )}
        </div>
      )}
    </Drawer>
  );
}

export default function Orders() {
  const { usd } = useUsd();
  const [query, setQuery] = useQuery();
  const page = Number(query.page || 1);
  const status = query.status || '';
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/order-requests', { page, limit: 20, status: status || undefined, search: query.search, from: query.from, to: query.to }),
    [page, status, query.search, query.from, query.to],
  );
  return (
    <div>
      <PageHeader title="الطلبات الواردة" subtitle="الطلبات اللي بعتها الزبائن من السلة. تواصل معهم، وبعد البيع سجّلها كبيعة." />
      <Tabs
        value={status}
        onChange={(v) => setQuery({ status: v || undefined, page: undefined })}
        tabs={[
          { value: '', label: 'الكل' },
          { value: 'new', label: 'جديد', count: data?.counts?.new },
          { value: 'contacted', label: 'تم التواصل', count: data?.counts?.contacted },
          { value: 'converted', label: 'تم البيع', count: data?.counts?.converted },
          { value: 'cancelled', label: 'ملغي', count: data?.counts?.cancelled },
        ]}
      />
      <div className="toolbar">
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="الاسم، الموبايل، أو رقم الطلب" />
        <DateRange allowAll value={{ from: query.from || '', to: query.to || '' }} onChange={(r) => setQuery({ from: r.from, to: r.to, page: undefined })} />
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 360, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="inbox" title="ما في طلبات" text="لما زبون يبعت طلب من السلة رح يظهر هون" />
      ) : (
        <div className={cx('card table-card', loading && 'is-loading')}>
          <div className="table-wrap">
            <table className="table is-clickable">
              <thead>
                <tr>
                  <th>#</th>
                  <th>الزبون</th>
                  <th>العنوان</th>
                  <th>القطع</th>
                  <th>المجموع</th>
                  <th>الحالة</th>
                  <th>الوقت</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((o) => (
                  <tr key={o.id} onClick={() => setQuery({ open: o.id })} className={cx(o.status === 'new' && 'is-highlight')}>
                    <td className="num">{o.number}</td>
                    <td>
                      <strong>{o.customer_name}</strong>
                      <small className="cell-sub" dir="ltr">{o.phone}</small>
                    </td>
                    <td className="cell-ellipsis">{[o.governorate, o.address].filter(Boolean).join(' — ') || '—'}</td>
                    <td className="num">{o.items_count}</td>
                    <td className="num">{usd(o.subtotal)}</td>
                    <td>
                      <Badge tone={ORDER_TONE[o.status]} dot>{ORDER_LABEL[o.status]}</Badge>
                    </td>
                    <td className="muted">{relative(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onChange={(p) => setQuery({ page: p })} />
        </div>
      )}
      <OrderDrawer id={query.open} onClose={() => setQuery({ open: undefined })} onChanged={reload} />
    </div>
  );
}
