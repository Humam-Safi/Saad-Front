import { useState } from 'react';
import { api } from '../../lib/api.js';
import { Link, navigate, useQuery } from '../../lib/router.jsx';
import { date } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Badge, Button, Drawer, Empty, ErrorState, Field, IconButton, Input, Pagination, Select, Skeleton, Textarea, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader, StatCard } from '../AdminLayout.jsx';
import { DateRange, ToolbarSearch } from '../shared.jsx';
import { MoneyInput, useUsd } from '../../components/MoneyInput.jsx';

function PurchaseDrawer({ id, onClose, onChanged }) {
  const { usd } = useUsd();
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
            <h4>البضاعة ({p.items_count} قطعة)</h4>
            <ul className="detail-items">
              {p.items.map((it) => (
                <li key={it.id} className="batch-line">
                  <div className="batch-line-row">
                    <div>
                      <strong>{it.category_name || 'بدون فئة'}</strong>
                      <span className="muted">
                        {it.quantity} قطعة × {usd(it.unit_cost)}
                        {it.product_name ? ` · ${it.product_name} ${it.size}` : ''}
                      </span>
                    </div>
                    <span>{usd(it.line_total)}</span>
                  </div>
                  {it.products && (
                    <>
                      {it.products.length > 0 && (
                        <ul className="batch-products">
                          {it.products.map((pr) => (
                            <li key={pr.id}>
                              <Link to={`/admin/products/${pr.id}`}>{pr.name_ar}</Link>
                              <span className="muted">{pr.batch_quantity ?? '—'} قطعة</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="batch-line-foot">
                        <span className={it.remaining > 0 ? 'text-warn' : 'text-success'}>
                          {it.remaining > 0 ? `باقي ${it.remaining} قطعة ما انربطت بمنتج` : 'كل القطع موزّعة على منتجات'}
                        </span>
                        {p.status === 'completed' && it.remaining > 0 && it.category_id && (
                          <Link to={`/admin/products/new?category=${it.category_id}&batch=${it.id}`} className="text-link">
                            + منتج من هالشروة
                          </Link>
                        )}
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <div className="detail-total">
              <span>المجموع</span>
              <strong>{usd(p.total_cost)}</strong>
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
  const { usd } = useUsd();
  const [query, setQuery] = useQuery();
  const page = Number(query.page || 1);
  const cats = useAsync(() => api.get('/admin/categories'), []);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/purchases', { page, limit: 20, from: query.from, to: query.to, search: query.search, category_id: query.category }),
    [page, query.from, query.to, query.search, query.category],
  );
  return (
    <div>
      <PageHeader
        title="المشتريات"
        subtitle="البضاعة اللي بتشتريها حسب الفئة (مثلاً 50 هودي). بتنحسب من المصاريف بالتقارير"
        actions={
          <Link to="/admin/purchases/new" className="btn btn-primary btn-md">
            <Icon name="plus" size={18} />
            <span>تسجيل شراء</span>
          </Link>
        }
      />
      <div className="toolbar">
        <DateRange allowAll value={{ from: query.from || '', to: query.to || '' }} onChange={(r) => setQuery({ from: r.from, to: r.to, page: undefined })} />
        <Select value={query.category || ''} onChange={(e) => setQuery({ category: e.target.value, page: undefined })}>
          <option value="">كل الفئات</option>
          {cats.data?.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_ar}
            </option>
          ))}
        </Select>
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="المورّد أو رقم العملية" />
      </div>
      {data && (
        <div className="stats-grid three">
          <StatCard label="مجموع المشتريات" value={usd(data.totals.total_cost)} icon="download" tone="dark" sub={`${data.meta.total} عملية`} />
          <StatCard label="عدد القطع" value={data.totals.units} icon="box" />
          <StatCard label="متوسط تكلفة القطعة" value={data.totals.units ? usd(Math.round(data.totals.total_cost / data.totals.units)) : '—'} icon="tag" />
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
                  <th>الفئات</th>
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
                    <td>
                      <div className="chips-row">
                        {p.categories.length ? p.categories.map((c) => <span key={c} className="size-pill">{c}</span>) : '—'}
                      </div>
                    </td>
                    <td>{p.supplier || '—'}</td>
                    <td className="num">{p.items_count}</td>
                    <td className="num">{usd(p.total_cost)}</td>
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
  const { usd } = useUsd();
  const cats = useAsync(() => api.get('/admin/categories'), []);
  const [lines, setLines] = useState([{ category_id: '', quantity: '', unit_cost: '' }]);
  const [form, setForm] = useState({ supplier: '', notes: '', purchased_at: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const categories = cats.data?.data ?? [];
  const valid = lines.filter((l) => l.category_id && Number(l.quantity) > 0 && l.unit_cost !== '');
  const total = valid.reduce((s, l) => s + Number(l.unit_cost) * Number(l.quantity), 0);
  const units = valid.reduce((s, l) => s + Number(l.quantity), 0);
  const update = (i, patch) => setLines(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    lines.forEach((l, i) => {
      if (!l.category_id && !l.quantity && !l.unit_cost) return;
      if (!l.category_id) errs[`${i}.category_id`] = 'اختار الفئة';
      if (!(Number(l.quantity) > 0)) errs[`${i}.quantity`] = 'الكمية';
      if (l.unit_cost === '' || Number(l.unit_cost) < 0) errs[`${i}.unit_cost`] = 'التكلفة';
    });
    setErrors(errs);
    if (Object.keys(errs).length) return toast('كمّل بيانات الأسطر', 'error');
    if (!valid.length) return toast('أضف فئة واحدة على الأقل', 'error');
    setSaving(true);
    try {
      const res = await api.post('/admin/purchases', {
        supplier: form.supplier || null,
        notes: form.notes || null,
        purchased_at: form.purchased_at ? new Date(form.purchased_at).toISOString() : undefined,
        items: valid.map((l) => ({ category_id: l.category_id, quantity: Number(l.quantity), unit_cost: Number(l.unit_cost) })),
      });
      toast(`انسجلت عملية الشراء #${res.purchase.number}`);
      navigate(`/admin/purchases?open=${res.purchase.id}`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <PageHeader back="/admin/purchases" title="تسجيل شراء بضاعة" subtitle="سجّل البضاعة حسب الفئة، مثلاً 50 هودي بسعر كذا للقطعة" />
      <div className="form-layout">
        <div className="form-main">
          <section className="card">
            <div className="card-head">
              <h3>البضاعة</h3>
              <span className="muted small">{units} قطعة</span>
            </div>
            {cats.data && !categories.length ? (
              <Empty icon="tag" title="ما في فئات" text="أضف فئة أولاً (هوديز، بناطلين…) لتسجّل الشراء عليها" action={<Link to="/admin/categories" className="btn btn-primary btn-md"><span>الفئات</span></Link>} />
            ) : (
              <>
                <div className="cat-lines">
                  <div className="cat-line cat-line-head">
                    <span>الفئة</span>
                    <span>الكمية</span>
                    <span>تكلفة القطعة</span>
                    <span>المجموع</span>
                    <span />
                  </div>
                  {lines.map((l, i) => (
                    <div key={i} className="cat-line">
                      <Field error={errors[`${i}.category_id`]}>
                        <Select value={l.category_id} onChange={(e) => update(i, { category_id: e.target.value })}>
                          <option value="">اختار الفئة…</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name_ar}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field error={errors[`${i}.quantity`]}>
                        <Input type="number" min="1" inputMode="numeric" placeholder="50" value={l.quantity} onChange={(e) => update(i, { quantity: e.target.value })} />
                      </Field>
                      <Field error={errors[`${i}.unit_cost`]}>
                        <MoneyInput placeholder="120000" value={l.unit_cost} onChange={(v) => update(i, { unit_cost: v })} />
                      </Field>
                      <span className="num cat-line-total">{l.quantity && l.unit_cost !== '' ? usd(Number(l.quantity) * Number(l.unit_cost)) : '—'}</span>
                      <IconButton icon="trash" size={16} label="حذف السطر" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, idx) => idx !== i))} type="button" />
                    </div>
                  ))}
                </div>
                <Button type="button" variant="ghost" icon="plus" onClick={() => setLines([...lines, { category_id: '', quantity: '', unit_cost: '' }])}>
                  إضافة فئة تانية
                </Button>
                <p className="muted small form-hint-block">
                  الشراء بينحسب بالمصاريف وبتقرير الربح والكاش. مخزون كل منتج (لون ومقاس) بتعدّله من صفحة المنتج.
                </p>
              </>
            )}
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
            <dl className="detail-dl totals">
              <dt>عدد القطع</dt>
              <dd>{units}</dd>
              <dt>متوسط تكلفة القطعة</dt>
              <dd>{units ? usd(Math.round(total / units)) : '—'}</dd>
              <dt>المجموع</dt>
              <dd>
                <strong>{usd(total)}</strong>
              </dd>
            </dl>
            <Button type="submit" block size="lg" icon="check" loading={saving} disabled={!valid.length}>
              تسجيل الشراء
            </Button>
          </section>
        </aside>
      </div>
    </form>
  );
}
