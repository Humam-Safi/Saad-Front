import { useState } from 'react';
import { api } from '../../lib/api.js';
import { Link, navigate, useQuery } from '../../lib/router.jsx';
import { date } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Badge, Button, Drawer, Empty, ErrorState, Field, Input, Pagination, Skeleton, Switch, Textarea, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader, StatCard } from '../AdminLayout.jsx';
import { DateRange, LineItems, syp, ToolbarSearch } from '../shared.jsx';

function PurchaseDrawer({ id, onClose, onChanged }) {
  const { toast, confirm } = useToast();
  const { data, error, reload, setData } = useAsync(() => (id ? api.get(`/admin/purchases/${id}`) : Promise.resolve(null)), [id]);
  const p = data?.purchase;
  const voidIt = async () => {
    if (!(await confirm({ title: 'إلغاء الشراء', message: 'رح تنقص الكميات من المخزون مرة تانية.', confirmLabel: 'إلغاء الشراء', danger: true }))) return;
    try {
      const res = await api.post(`/admin/purchases/${id}/void`);
      setData({ purchase: res.purchase });
      toast('انلغت عملية الشراء');
      onChanged();
    } catch (e) {
      const items = e.details?.items;
      toast(items ? `${e.message}: ${items.map((x) => `${x.product_name} ${x.size}`).join('، ')}` : e.message, 'error');
    }
  };
  return (
    <Drawer open={!!id} onClose={onClose} width={480} title={p ? `شراء #${p.number}` : 'عملية شراء'}>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !p ? (
        <Skeleton style={{ height: 300 }} />
      ) : (
        <div className="order-detail">
          <div className="order-detail-status">
            <Badge tone={p.status === 'completed' ? 'success' : 'neutral'} dot>{p.status === 'completed' ? 'مكتملة' : 'ملغاة'}</Badge>
            <span className="muted">{date(p.purchased_at, true)}</span>
          </div>
          <section className="detail-block">
            <dl className="detail-dl">
              <dt>المورّد</dt>
              <dd>{p.supplier || '—'}</dd>
              <dt>سجّلها</dt>
              <dd>{p.created_by_name || '—'}</dd>
            </dl>
            {p.notes && <p className="detail-note">“{p.notes}”</p>}
          </section>
          <section className="detail-block">
            <h4>القطع ({p.items_count})</h4>
            <ul className="detail-items">
              {p.items.map((it) => (
                <li key={it.id}>
                  <div>
                    <strong>{it.product_name}</strong>
                    <span className="muted">
                      {it.size} × {it.quantity} · {syp(it.unit_cost)}
                    </span>
                  </div>
                  <span>{syp(it.line_total)}</span>
                </li>
              ))}
            </ul>
            <div className="detail-total">
              <span>المجموع</span>
              <strong>{syp(p.total_cost)}</strong>
            </div>
          </section>
          {p.status === 'completed' && (
            <Button variant="ghost" icon="ban" onClick={voidIt}>
              إلغاء عملية الشراء
            </Button>
          )}
        </div>
      )}
    </Drawer>
  );
}

export default function Purchases() {
  const [query, setQuery] = useQuery();
  const page = Number(query.page || 1);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/purchases', { page, limit: 20, from: query.from, to: query.to, search: query.search }),
    [page, query.from, query.to, query.search],
  );
  return (
    <div>
      <PageHeader
        title="المشتريات"
        subtitle="البضاعة اللي بتشتريها من الورشة أو المورّد: بتزيد المخزون وبتنحسب من المصاريف"
        actions={
          <Link to="/admin/purchases/new" className="btn btn-primary btn-md">
            <Icon name="plus" size={18} />
            <span>تسجيل شراء</span>
          </Link>
        }
      />
      <div className="toolbar">
        <DateRange allowAll value={{ from: query.from || '', to: query.to || '' }} onChange={(r) => setQuery({ from: r.from, to: r.to, page: undefined })} />
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="المورّد أو رقم العملية" />
      </div>
      {data && (
        <div className="stats-grid three">
          <StatCard label="مجموع المشتريات" value={syp(data.totals.total_cost)} icon="download" tone="dark" sub={`${data.meta.total} عملية`} />
        </div>
      )}
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 300, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="download" title="ما في مشتريات مسجلة" text="سجّل البضاعة اللي بتشتريها لحتى يكون حساب الربح والكاش دقيق" action={<Link to="/admin/purchases/new" className="btn btn-primary btn-md"><span>تسجيل شراء</span></Link>} />
      ) : (
        <div className={cx('card table-card', loading && 'is-loading')}>
          <div className="table-wrap">
            <table className="table is-clickable">
              <thead>
                <tr>
                  <th>#</th>
                  <th>التاريخ</th>
                  <th>المورّد</th>
                  <th>القطع</th>
                  <th>المجموع</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((p) => (
                  <tr key={p.id} onClick={() => setQuery({ open: p.id })} className={cx(p.status === 'void' && 'is-void')}>
                    <td className="num">{p.number}</td>
                    <td>{date(p.purchased_at, true)}</td>
                    <td>{p.supplier || '—'}</td>
                    <td className="num">{p.items_count}</td>
                    <td className="num">{syp(p.total_cost)}</td>
                    <td>
                      <Badge tone={p.status === 'completed' ? 'success' : 'neutral'}>{p.status === 'completed' ? 'مكتملة' : 'ملغاة'}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onChange={(p) => setQuery({ page: p })} />
        </div>
      )}
      <PurchaseDrawer id={query.open} onClose={() => setQuery({ open: undefined })} onChanged={reload} />
    </div>
  );
}

export function NewPurchase() {
  const { toast } = useToast();
  const [lines, setLines] = useState([]);
  const [form, setForm] = useState({ supplier: '', notes: '', purchased_at: '', update_cost_price: true });
  const [saving, setSaving] = useState(false);
  const total = lines.reduce((s, l) => s + (Number(l.unit_cost) || 0) * l.quantity, 0);
  const submit = async (e) => {
    e.preventDefault();
    if (!lines.length) return toast('أضف منتج واحد على الأقل', 'error');
    setSaving(true);
    try {
      const res = await api.post('/admin/purchases', {
        supplier: form.supplier || null,
        notes: form.notes || null,
        purchased_at: form.purchased_at ? new Date(form.purchased_at).toISOString() : undefined,
        update_cost_price: form.update_cost_price,
        items: lines.map((l) => ({ product_id: l.product.id, size: l.size, quantity: l.quantity, unit_cost: Number(l.unit_cost) })),
      });
      toast(`انسجلت عملية الشراء #${res.purchase.number} وزاد المخزون`);
      navigate(`/admin/purchases?open=${res.purchase.id}`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  return (
    <form onSubmit={submit}>
      <PageHeader back="/admin/purchases" title="تسجيل شراء بضاعة" subtitle="الكميات بتنضاف للمخزون مباشرة. فيك تضيف مقاس جديد للمنتج من هون كمان." />
      <div className="form-layout">
        <div className="form-main">
          <section className="card">
            <div className="card-head">
              <h3>البضاعة</h3>
            </div>
            <LineItems lines={lines} setLines={setLines} priceKey="unit_cost" priceLabel="تكلفة القطعة" />
          </section>
        </div>
        <aside className="form-side">
          <section className="card">
            <h3>التفاصيل</h3>
            <Field label="المورّد / الورشة">
              <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} />
            </Field>
            <Field label="التاريخ" hint="فاضي = الآن">
              <Input type="datetime-local" value={form.purchased_at} onChange={(e) => setForm({ ...form, purchased_at: e.target.value })} />
            </Field>
            <Field label="ملاحظات">
              <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
            <Switch checked={form.update_cost_price} onChange={(v) => setForm({ ...form, update_cost_price: v })} label="حدّث سعر تكلفة المنتجات بهالأسعار" />
            <div className="detail-total">
              <span>المجموع</span>
              <strong>{syp(total)}</strong>
            </div>
            <Button type="submit" block size="lg" icon="check" loading={saving} disabled={!lines.length}>
              تسجيل الشراء
            </Button>
          </section>
        </aside>
      </div>
    </form>
  );
}
