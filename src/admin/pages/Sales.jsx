import { useState } from 'react';
import { api } from '../../lib/api.js';
import { Link, navigate, useQuery } from '../../lib/router.jsx';
import { CHANNELS, date } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Badge, Button, Drawer, Empty, ErrorState, Field, Input, Pagination, Select, Skeleton, Textarea, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader, StatCard } from '../AdminLayout.jsx';
import { DateRange, LineItems, ToolbarSearch } from '../shared.jsx';
import { MoneyInput, useUsd } from '../../components/MoneyInput.jsx';
import { ReturnModal, SaleReturns } from '../returns.jsx';

function SaleDrawer({ id, onClose, onChanged }) {
  const { usd } = useUsd();
  const { toast, confirm } = useToast();
  const { data, error, reload, setData } = useAsync(() => (id ? api.get(`/admin/sales/${id}`) : Promise.resolve(null)), [id]);
  const sale = data?.sale;
  const [returning, setReturning] = useState(false);
  const canReturn = sale?.status === 'completed' && sale.items.some((i) => i.returnable_quantity > 0);
  const hasReturns = sale?.returns?.some((r) => r.status === 'completed');
  const voidSale = async () => {
    if (!(await confirm({ title: 'إلغاء البيعة', message: 'رح ترجع القطع للمخزون وتنشال البيعة من التقارير.', confirmLabel: 'إلغاء البيعة', danger: true }))) return;
    try {
      const res = await api.post(`/admin/sales/${id}/void`);
      setData({ sale: res.sale });
      toast('انلغت البيعة ورجعت القطع للمخزون');
      onChanged();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  return (
    <Drawer open={!!id} onClose={onClose} width={500} title={sale ? `بيعة #${sale.number}` : 'البيعة'}>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !sale ? (
        <Skeleton style={{ height: 300 }} />
      ) : (
        <div className="order-detail">
          <div className="order-detail-status">
            <Badge tone={sale.status === 'completed' ? 'success' : 'neutral'} dot>{sale.status === 'completed' ? 'مكتملة' : 'ملغاة'}</Badge>
            {sale.return_status !== 'none' && <Badge tone="warn">{sale.return_status === 'full' ? 'مرتجعة بالكامل' : 'مرتجع جزئي'}</Badge>}
            <span className="muted">{date(sale.sold_at, true)}</span>
          </div>
          <section className="detail-block">
            <h4>التفاصيل</h4>
            <dl className="detail-dl">
              <dt>الزبون</dt>
              <dd>{sale.customer_name || '—'}</dd>
              <dt>الموبايل</dt>
              <dd dir="ltr">{sale.phone || '—'}</dd>
              <dt>القناة</dt>
              <dd>{CHANNELS[sale.channel]}</dd>
              {sale.order_request_number && (
                <>
                  <dt>من الطلب</dt>
                  <dd>
                    <Link to={`/admin/orders?open=${sale.order_request_id}`}>#{sale.order_request_number}</Link>
                  </dd>
                </>
              )}
              <dt>سجّلها</dt>
              <dd>{sale.created_by_name || '—'}</dd>
            </dl>
            {sale.notes && <p className="detail-note">“{sale.notes}”</p>}
          </section>
          <section className="detail-block">
            <h4>القطع</h4>
            <ul className="detail-items">
              {sale.items.map((it) => (
                <li key={it.id}>
                  <div>
                    <strong>{it.product_name}</strong>
                    <span className="muted">
                      {it.size} × {it.quantity} · بيع {usd(it.unit_price)} · تكلفة {usd(it.unit_cost)}
                    </span>
                    {it.returned_quantity > 0 && <span className="item-returned">رجع منها {it.returned_quantity}</span>}
                  </div>
                  <div className="detail-item-end">
                    <span>{usd(it.line_revenue)}</span>
                    <small className="text-success">{usd(it.line_profit, { plus: true })}</small>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="detail-dl totals">
              <dt>المجموع</dt>
              <dd>{usd(sale.subtotal)}</dd>
              {sale.discount_amount > 0 && (
                <>
                  <dt>خصم</dt>
                  <dd className="text-sale">{usd(-sale.discount_amount)}</dd>
                </>
              )}
              <dt>الإيراد</dt>
              <dd><strong>{usd(sale.total_revenue)}</strong></dd>
              <dt>التكلفة</dt>
              <dd>{usd(sale.total_cost)}</dd>
              <dt>الربح</dt>
              <dd><strong className="text-success">{usd(sale.profit)}</strong></dd>
              {sale.refunded_amount > 0 && (
                <>
                  <dt>مرجّع للزبون</dt>
                  <dd className="text-sale">{usd(-sale.refunded_amount)}</dd>
                  <dt>صافي الإيراد</dt>
                  <dd><strong>{usd(sale.net_revenue)}</strong></dd>
                  <dt>صافي الربح</dt>
                  <dd><strong className={sale.net_profit >= 0 ? 'text-success' : 'text-danger'}>{usd(sale.net_profit)}</strong></dd>
                </>
              )}
            </dl>
          </section>
          <SaleReturns sale={sale} onChanged={() => { reload(); onChanged(); }} />
          {sale.status === 'completed' && (
            <div className="detail-actions">
              {canReturn && (
                <Button icon="swap" onClick={() => setReturning(true)}>
                  تسجيل مرتجع
                </Button>
              )}
              {hasReturns ? (
                <small className="muted">لإلغاء البيعة ألغِ مرتجعاتها أول</small>
              ) : (
                <Button variant="ghost" icon="ban" onClick={voidSale}>
                  إلغاء البيعة
                </Button>
              )}
            </div>
          )}
          {returning && (
            <ReturnModal
              sale={sale}
              onClose={() => setReturning(false)}
              onDone={(updated) => {
                setReturning(false);
                setData({ sale: updated });
                onChanged();
              }}
            />
          )}
        </div>
      )}
    </Drawer>
  );
}

export default function Sales() {
  const { usd } = useUsd();
  const [query, setQuery] = useQuery();
  const page = Number(query.page || 1);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/sales', { page, limit: 20, from: query.from, to: query.to, channel: query.channel, status: query.status, search: query.search }),
    [page, query.from, query.to, query.channel, query.status, query.search],
  );
  return (
    <div>
      <PageHeader
        title="المبيعات"
        subtitle="كل بيعة بتنسجل هون بتنقص من المخزون وبتدخل بحساب الربح"
        actions={
          <Link to="/admin/sales/new" className="btn btn-primary btn-md">
            <Icon name="plus" size={18} />
            <span>تسجيل بيعة</span>
          </Link>
        }
      />
      <div className="toolbar">
        <DateRange allowAll value={{ from: query.from || '', to: query.to || '' }} onChange={(r) => setQuery({ from: r.from, to: r.to, page: undefined })} />
        <Select value={query.channel || ''} onChange={(e) => setQuery({ channel: e.target.value, page: undefined })}>
          <option value="">كل القنوات</option>
          {Object.entries(CHANNELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </Select>
        <Select value={query.status || ''} onChange={(e) => setQuery({ status: e.target.value, page: undefined })}>
          <option value="">كل الحالات</option>
          <option value="completed">مكتملة</option>
          <option value="void">ملغاة</option>
        </Select>
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="الزبون أو رقم البيعة" />
      </div>
      {data && (
        <div className="stats-grid three">
          <StatCard
            label="الإيراد"
            value={usd(data.totals.net_revenue)}
            icon="receipt"
            tone="dark"
            sub={data.totals.refunds > 0 ? `${data.meta.total} بيعة · بعد ${usd(data.totals.refunds)} مرتجع` : `${data.meta.total} بيعة`}
          />
          <StatCard label="التكلفة" value={usd(data.totals.cost)} icon="box" />
          <StatCard label="الربح" value={usd(data.totals.net_profit)} icon="chart" tone="gold" sub={data.totals.refunds > 0 ? 'بعد المرتجعات' : undefined} />
        </div>
      )}
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 360, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="receipt" title="ما في مبيعات بهالفترة" action={<Link to="/admin/sales/new" className="btn btn-primary btn-md"><span>تسجيل بيعة</span></Link>} />
      ) : (
        <div className={cx('card table-card', loading && 'is-loading')}>
          <div className="table-wrap">
            <table className="table is-clickable">
              <thead>
                <tr>
                  <th>#</th>
                  <th>التاريخ</th>
                  <th>الزبون</th>
                  <th>القناة</th>
                  <th>القطع</th>
                  <th>الإيراد</th>
                  <th>الربح</th>
                  <th>الحالة</th>
                </tr>
              </thead>
              <tbody>
                {data.data.map((s) => (
                  <tr key={s.id} onClick={() => setQuery({ open: s.id })} className={cx(s.status === 'void' && 'is-void')}>
                    <td className="num">{s.number}</td>
                    <td>{date(s.sold_at, true)}</td>
                    <td>{s.customer_name || '—'}</td>
                    <td>{CHANNELS[s.channel]}</td>
                    <td className="num">{s.items_count}</td>
                    <td className="num">
                      {usd(s.net_revenue)}
                      {s.refunded_amount > 0 && <small className="cell-sub text-sale">مرتجع {usd(-s.refunded_amount)}</small>}
                    </td>
                    <td className="num text-success">{usd(s.net_profit)}</td>
                    <td>
                      <Badge tone={s.status === 'completed' ? 'success' : 'neutral'}>{s.status === 'completed' ? 'مكتملة' : 'ملغاة'}</Badge>
                      {s.return_status !== 'none' && s.status === 'completed' && (
                        <Badge tone="warn">{s.return_status === 'full' ? 'مرتجعة' : 'مرتجع جزئي'}</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onChange={(p) => setQuery({ page: p })} />
        </div>
      )}
      <SaleDrawer id={query.open} onClose={() => setQuery({ open: undefined })} onChanged={reload} />
    </div>
  );
}

export function NewSale() {
  const { toast } = useToast();
  const { usd } = useUsd();
  const [lines, setLines] = useState([]);
  const [form, setForm] = useState({ customer_name: '', phone: '', channel: 'instagram', notes: '', discount_amount: '', sold_at: '' });
  const [saving, setSaving] = useState(false);
  const subtotal = lines.reduce((s, l) => s + (Number(l.unit_price) || 0) * l.quantity, 0);
  const cost = lines.reduce((s, l) => s + (Number(l.product.cost_price) || 0) * l.quantity, 0);
  const revenue = subtotal - (Number(form.discount_amount) || 0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!lines.length) return toast('أضف منتج واحد على الأقل', 'error');
    setSaving(true);
    try {
      const res = await api.post('/admin/sales', {
        customer_name: form.customer_name || null,
        phone: form.phone || null,
        channel: form.channel,
        notes: form.notes || null,
        discount_amount: form.discount_amount ? Number(form.discount_amount) : undefined,
        sold_at: form.sold_at ? new Date(form.sold_at).toISOString() : undefined,
        items: lines.map((l) => ({ product_id: l.product.id, size: l.size, quantity: l.quantity, unit_price: Number(l.unit_price) })),
      });
      toast(`انسجلت البيعة #${res.sale.number}`);
      navigate(`/admin/sales?open=${res.sale.id}`);
    } catch (err) {
      const items = err.details?.items;
      toast(items ? `${err.message}: ${items.map((x) => `${x.name} ${x.size} (متوفر ${x.available})`).join('، ')}` : err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <PageHeader back="/admin/sales" title="تسجيل بيعة" subtitle="بيعة من إنستغرام، واتساب، المحل… بتنقص الكميات من المخزون مباشرة" />
      <div className="form-layout">
        <div className="form-main">
          <section className="card">
            <div className="card-head">
              <h3>القطع المباعة</h3>
            </div>
            <LineItems lines={lines} setLines={setLines} />
            {!lines.length && <p className="muted small">ابحث عن المنتج وأضفه، وبعدين اختار المقاس والكمية. فيك تعدّل سعر القطعة إذا بعتها بسعر مختلف.</p>}
          </section>
          <section className="card">
            <div className="card-head">
              <h3>الزبون (اختياري)</h3>
            </div>
            <div className="form-grid">
              <Field label="الاسم">
                <Input value={form.customer_name} onChange={set('customer_name')} />
              </Field>
              <Field label="الموبايل">
                <Input dir="ltr" value={form.phone} onChange={set('phone')} />
              </Field>
              <Field label="ملاحظات" className="span-2">
                <Textarea rows={2} value={form.notes} onChange={set('notes')} />
              </Field>
            </div>
          </section>
        </div>
        <aside className="form-side">
          <section className="card">
            <h3>البيعة</h3>
            <Field label="القناة">
              <Select value={form.channel} onChange={set('channel')}>
                {Object.entries(CHANNELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </Select>
            </Field>
            <Field label="تاريخ البيع" hint="فاضي = الآن">
              <Input type="datetime-local" value={form.sold_at} onChange={set('sold_at')} />
            </Field>
            <Field label="خصم على كامل البيعة">
              <MoneyInput value={form.discount_amount} onChange={(v) => setForm({ ...form, discount_amount: v })} />
            </Field>
            <dl className="detail-dl totals">
              <dt>المجموع</dt>
              <dd>{usd(subtotal)}</dd>
              <dt>الإيراد</dt>
              <dd><strong>{usd(revenue)}</strong></dd>
              <dt>التكلفة</dt>
              <dd>{usd(cost)}</dd>
              <dt>الربح المتوقع</dt>
              <dd><strong className={revenue - cost >= 0 ? 'text-success' : 'text-danger'}>{usd(revenue - cost)}</strong></dd>
            </dl>
            <Button type="submit" block size="lg" icon="check" loading={saving} disabled={!lines.length}>
              تسجيل البيعة
            </Button>
          </section>
        </aside>
      </div>
    </form>
  );
}
