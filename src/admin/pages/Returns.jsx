import { useState } from 'react';
import { api } from '../../lib/api.js';
import { Link, useQuery } from '../../lib/router.jsx';
import { date } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Badge, Button, Empty, ErrorState, Pagination, Select, Skeleton, Tabs, useAsync, useToast, cx } from '../../components/ui.jsx';
import { useUsd } from '../../components/MoneyInput.jsx';
import { PageHeader, StatCard } from '../AdminLayout.jsx';
import { DateRange, ToolbarSearch } from '../shared.jsx';
import { CONDITION, DAMAGED_STATUS, DamageFromStockModal } from '../returns.jsx';

function ReturnsTab({ query, setQuery }) {
  const { usd } = useUsd();
  const { toast, confirm } = useToast();
  const page = Number(query.page || 1);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/returns', { page, limit: 20, from: query.from, to: query.to, condition: query.condition, search: query.search }),
    [page, query.from, query.to, query.condition, query.search],
  );
  const voidReturn = async (r) => {
    if (!(await confirm({ title: `إلغاء المرتجع #${r.number}`, message: 'القطع اللي رجعت للمخزن رح تطلع منه من جديد، والمعطوب ينشال من القائمة.', confirmLabel: 'إلغاء المرتجع', danger: true }))) return;
    try {
      await api.post(`/admin/returns/${r.id}/void`);
      toast('انلغى المرتجع');
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  return (
    <>
      <div className="toolbar">
        <DateRange allowAll value={{ from: query.from || '', to: query.to || '' }} onChange={(r) => setQuery({ from: r.from, to: r.to, page: undefined })} />
        <Select value={query.condition || ''} onChange={(e) => setQuery({ condition: e.target.value, page: undefined })}>
          <option value="">كل المرتجعات</option>
          <option value="restock">فيها قطع رجعت للمخزن</option>
          <option value="damaged">فيها قطع معطوبة</option>
        </Select>
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="رقم المرتجع أو البيعة، الزبون، المنتج" />
      </div>
      {data && (
        <div className="stats-grid">
          <StatCard label="مرجّع للزبائن" value={usd(data.totals.refunds)} icon="cash" tone="dark" sub={`${data.meta.total} مرتجع`} />
          <StatCard label="رجع للمخزن" value={`${data.totals.restocked_items} قطعة`} icon="refresh" />
          <StatCard label="معطوب من المرتجعات" value={`${data.totals.damaged_items} قطعة`} icon="alert" />
          <StatCard label="أثرها على الربح" value={usd(data.totals.profit_impact)} icon="chart" tone="gold" sub="المرجّع ناقص تكلفة اللي رجع للمخزن" />
        </div>
      )}
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 320, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="swap" title="ما في مرتجعات" text="المرتجع بينسجل من البيعة نفسها: افتح البيعة من صفحة المبيعات واكبس «تسجيل مرتجع»" action={<Link to="/admin/sales" className="btn btn-secondary btn-md"><span>المبيعات</span></Link>} />
      ) : (
        <div className={cx('card table-card', loading && 'is-loading')}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>التاريخ</th>
                  <th>البيعة</th>
                  <th>القطع</th>
                  <th>السبب</th>
                  <th>المرجّع</th>
                  <th>الحالة</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.data.map((r) => (
                  <tr key={r.id} className={cx(r.status === 'void' && 'is-void')}>
                    <td className="num">{r.number}</td>
                    <td>{date(r.returned_at, true)}</td>
                    <td>
                      <Link to={`/admin/sales?open=${r.sale_id}`}>#{r.sale_number}</Link>
                      {r.customer_name && <small className="cell-sub">{r.customer_name}</small>}
                    </td>
                    <td>
                      <ul className="return-items-cell">
                        {r.items.map((it) => (
                          <li key={it.id}>
                            <span>
                              {it.product_name} · {it.size} × {it.quantity}
                            </span>
                            <Badge tone={CONDITION[it.condition].tone}>{CONDITION[it.condition].label}</Badge>
                          </li>
                        ))}
                      </ul>
                    </td>
                    <td className="muted">{r.reason || '—'}</td>
                    <td className="num text-sale">{usd(-r.refund_amount)}</td>
                    <td>{r.status === 'void' ? <Badge tone="neutral">ملغى</Badge> : <Badge tone="success">مسجّل</Badge>}</td>
                    <td>
                      {r.status === 'completed' && (
                        <button type="button" className="text-link small text-danger" onClick={() => voidReturn(r)}>
                          إلغاء
                        </button>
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
    </>
  );
}

function DamagedTab({ query, setQuery }) {
  const { usd } = useUsd();
  const { toast, confirm } = useToast();
  const page = Number(query.page || 1);
  const status = query.dstatus || 'pending';
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState(null);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/damaged', { page, limit: 20, status: status === 'all' ? undefined : status, search: query.search }),
    [page, status, query.search],
  );
  const setStatus = async (d, next) => {
    const msg = {
      repaired: { title: 'تصلّحت القطعة؟', message: `رح ترجع ${d.quantity} قطعة من ${d.product_name} (${d.size}) للمخزن وتنعرض للبيع. هالخطوة نهائية.`, ok: 'رجّعها للمخزن' },
      disposed: { title: 'تالفة نهائياً؟', message: `رح تنحسب ${d.quantity} قطعة من ${d.product_name} (${d.size}) خسارة وما بترجع للبيع.`, ok: 'تالف' },
    }[next];
    if (msg && !(await confirm({ title: msg.title, message: msg.message, confirmLabel: msg.ok, danger: next === 'disposed' }))) return;
    setBusy(d.id + next);
    try {
      await api.patch(`/admin/damaged/${d.id}`, { status: next });
      toast(next === 'repaired' ? 'رجعت القطع للمخزن' : next === 'disposed' ? 'انحسبت تالفة' : 'رجعت على جنب');
      reload();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(null);
    }
  };
  const sum = data?.summary;
  return (
    <>
      {sum && (
        <div className="stats-grid three">
          <StatCard label="على جنب" value={`${sum.pending.units} قطعة`} icon="alert" tone="dark" sub={`تكلفتها ${usd(sum.pending.cost)}`} />
          <StatCard label="تصلّح ورجع للمخزن" value={`${sum.repaired.units} قطعة`} icon="refresh" sub={usd(sum.repaired.cost)} />
          <StatCard label="تالف" value={`${sum.disposed.units} قطعة`} icon="trash" tone="gold" sub={`خسارة ${usd(sum.disposed.cost)}`} />
        </div>
      )}
      <Tabs
        value={status}
        onChange={(v) => setQuery({ dstatus: v === 'pending' ? undefined : v, page: undefined })}
        tabs={[
          { value: 'pending', label: 'على جنب', count: sum?.pending.count },
          { value: 'repaired', label: 'تصلّح', count: sum?.repaired.count },
          { value: 'disposed', label: 'تالف', count: sum?.disposed.count },
          { value: 'all', label: 'الكل' },
        ]}
      />
      <div className="toolbar">
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="المنتج أو العطل" />
        <Button variant="secondary" icon="plus" onClick={() => setAdding(true)}>
          معطوب من المخزن
        </Button>
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 320, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="alert" title={status === 'pending' ? 'ما في شي على جنب' : 'ما في شي هون'} text="القطع المعطوبة بتوصل لهون من المرتجعات، أو سجّلها من المخزن مباشرة" />
      ) : (
        <div className={cx('card table-card', loading && 'is-loading')}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>القطعة</th>
                  <th>الكمية</th>
                  <th>التكلفة</th>
                  <th>من وين</th>
                  <th>العطل</th>
                  <th>التاريخ</th>
                  <th>الحالة</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.data.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className="cell-product">
                        {d.product_id ? (
                          <Link to={`/admin/products/${d.product_id}`}>
                            <strong>{d.product_name}</strong>
                          </Link>
                        ) : (
                          <strong>{d.product_name}</strong>
                        )}
                      </div>
                      <small className="cell-sub">مقاس {d.size}</small>
                    </td>
                    <td className="num">{d.quantity}</td>
                    <td className="num">{usd(d.total_cost)}</td>
                    <td>
                      {d.source === 'return' ? (
                        <>
                          مرتجع #{d.return_number}
                          <small className="cell-sub">
                            <Link to={`/admin/sales?open=${d.sale_id}`}>بيعة #{d.sale_number}</Link>
                          </small>
                        </>
                      ) : (
                        'من المخزن'
                      )}
                    </td>
                    <td className="muted">{d.reason || '—'}</td>
                    <td>{date(d.created_at)}</td>
                    <td>
                      <Badge tone={DAMAGED_STATUS[d.status].tone} dot>{DAMAGED_STATUS[d.status].label}</Badge>
                      {d.resolved_at && <small className="cell-sub">{date(d.resolved_at)}</small>}
                    </td>
                    <td>
                      <div className="row-actions damaged-actions">
                        {d.status === 'pending' && (
                          <>
                            <Button size="sm" variant="secondary" icon="refresh" loading={busy === d.id + 'repaired'} onClick={() => setStatus(d, 'repaired')}>
                              تصلّح
                            </Button>
                            <Button size="sm" variant="ghost" icon="trash" loading={busy === d.id + 'disposed'} onClick={() => setStatus(d, 'disposed')}>
                              تالف
                            </Button>
                          </>
                        )}
                        {d.status === 'disposed' && (
                          <button type="button" className="text-link small" onClick={() => setStatus(d, 'pending')}>
                            رجّعها على جنب
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={data.meta} onChange={(p) => setQuery({ page: p })} />
        </div>
      )}
      {adding && (
        <DamageFromStockModal
          onClose={() => setAdding(false)}
          onDone={() => {
            setAdding(false);
            setQuery({ dstatus: undefined, page: undefined });
            reload();
          }}
        />
      )}
    </>
  );
}

export default function Returns() {
  const [query, setQuery] = useQuery();
  const tab = query.tab === 'damaged' ? 'damaged' : 'returns';
  return (
    <div>
      <PageHeader
        title="المرتجعات والمعطوب"
        subtitle="المرتجع السليم بيرجع للمخزن، والمعطوب بينحط على جنب لحد ما يتصلّح أو ينحسب تالف"
        actions={
          <Link to="/admin/sales" className="btn btn-secondary btn-md">
            <Icon name="receipt" size={18} />
            <span>سجّل مرتجع من بيعة</span>
          </Link>
        }
      />
      <div className="segmented">
        <button type="button" className={cx(tab === 'returns' && 'is-active')} onClick={() => setQuery({ tab: undefined, page: undefined, search: undefined, dstatus: undefined })}>
          <Icon name="swap" size={17} /> المرتجعات
        </button>
        <button type="button" className={cx(tab === 'damaged' && 'is-active')} onClick={() => setQuery({ tab: 'damaged', page: undefined, search: undefined, from: undefined, to: undefined, condition: undefined })}>
          <Icon name="alert" size={17} /> المعطوب
        </button>
      </div>
      {tab === 'returns' ? <ReturnsTab query={query} setQuery={setQuery} /> : <DamagedTab query={query} setQuery={setQuery} />}
    </div>
  );
}
