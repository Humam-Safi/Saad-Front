import { api } from '../../lib/api.js';
import { useQuery, Link } from '../../lib/router.jsx';
import { CHANNELS, num, isoDay } from '../../lib/format.js';
import { BarList, Donut, LineChart } from '../../components/charts.jsx';
import { ErrorState, Skeleton, Tabs, useAsync } from '../../components/ui.jsx';
import { PageHeader, StatCard } from '../AdminLayout.jsx';
import { DateRange, Thumb } from '../shared.jsx';
import { useUsd } from '../../components/MoneyInput.jsx';

function Summary() {
  const { usd, short, chart } = useUsd();
  const [query, setQuery] = useQuery();
  const range = { from: query.from || isoDay().slice(0, 8) + '01', to: query.to || isoDay() };
  const { data, error, loading, reload } = useAsync(() => api.get('/admin/reports/summary', range), [range.from, range.to]);

  return (
    <>
      <div className="toolbar">
        <DateRange value={range} onChange={(r) => setQuery({ from: r.from, to: r.to })} />
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <div className="stats-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 128, borderRadius: 18 }} />
          ))}
        </div>
      ) : (
        <div className={loading ? 'is-loading' : ''}>
          <div className="stats-grid">
            <StatCard label="المبيعات" value={usd(data.sales.revenue)} icon="receipt" tone="dark" change={data.previous_period.change_percent.revenue} sub={`${data.sales.count} بيعة · ${data.sales.items_sold} قطعة`} />
            <StatCard label="تكلفة البضاعة المباعة" value={usd(data.sales.cost_of_goods)} icon="box" sub={data.sales.discounts ? `خصومات ${usd(data.sales.discounts)}` : 'حسب سعر التكلفة وقت البيع'} />
            <StatCard label="الربح" value={usd(data.sales.profit)} icon="chart" tone="gold" change={data.previous_period.change_percent.profit} sub={`هامش ${data.sales.margin_percent}% · متوسط البيعة ${usd(data.sales.average_sale)}`} />
            <StatCard label="المشتريات" value={usd(data.purchases.total)} icon="download" change={data.previous_period.change_percent.purchases} sub={`${data.purchases.count} عملية · ${data.purchases.items} قطعة`} />
          </div>

          <div className="cash-strip card">
            <div>
              <span className="muted">صافي الكاش بالفترة (المبيعات − المشتريات)</span>
              <strong className={data.net_cash >= 0 ? 'text-success' : 'text-danger'}>{usd(data.net_cash)}</strong>
            </div>
            <div className="muted small">
              مقارنة مع الفترة السابقة ({data.previous_period.from} ← {data.previous_period.to}): مبيعات {usd(data.previous_period.revenue)} · ربح {usd(data.previous_period.profit)}
            </div>
          </div>

          <section className="card">
            <div className="card-head">
              <h3>{data.period.group_by === 'month' ? 'حسب الشهر' : 'حسب اليوم'}</h3>
            </div>
            <LineChart
              {...chart}
              data={data.series}
              formatLabel={(p) => (data.period.group_by === 'month' ? p : p.slice(5))}
              series={[
                { key: 'revenue', label: 'المبيعات', color: '#384c40', area: true },
                { key: 'profit', label: 'الربح', color: '#b08d57' },
                { key: 'purchases', label: 'المشتريات', color: '#c8553d', dashed: true },
              ]}
            />
          </section>

          <div className="report-grid">
            <section className="card">
              <div className="card-head">
                <h3>الأكثر مبيعاً</h3>
              </div>
              {data.top_products.length ? (
                <table className="table compact-table">
                  <thead>
                    <tr>
                      <th>المنتج</th>
                      <th>القطع</th>
                      <th>المبيعات</th>
                      <th>الربح</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.top_products.map((p) => (
                      <tr key={p.product_id || p.name}>
                        <td>
                          <div className="cell-product">
                            <Thumb product={{ images: { real: p.image ? { thumb: p.image } : null } }} size={28} />
                            {p.product_id ? <Link to={`/admin/products/${p.product_id}`}>{p.name}</Link> : p.name}
                          </div>
                        </td>
                        <td className="num">{p.quantity}</td>
                        <td className="num">{usd(p.revenue)}</td>
                        <td className="num text-success">{usd(p.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="muted empty-line">ما في مبيعات بهالفترة</p>
              )}
            </section>
            <section className="card">
              <div className="card-head">
                <h3>حسب القناة</h3>
              </div>
              <Donut items={data.by_channel.map((c) => ({ label: CHANNELS[c.channel] || c.channel, value: c.revenue }))} format={usd} formatTotal={short} centerLabel="مبيعات" />
            </section>
            <section className="card">
              <div className="card-head">
                <h3>المبيعات حسب الفئة</h3>
              </div>
              <BarList items={data.by_category.map((c) => ({ label: c.name, value: c.revenue, sub: `${c.quantity} قطعة · ربح ${usd(c.profit)}` }))} format={usd} />
            </section>
          </div>
          <div className="report-grid two">
            <section className="card">
              <div className="card-head">
                <h3>المشتريات حسب الفئة</h3>
                <Link to="/admin/purchases/new" className="text-link">
                  تسجيل شراء
                </Link>
              </div>
              {data.purchases_by_category?.length ? (
                <table className="table compact-table">
                  <thead>
                    <tr>
                      <th>الفئة</th>
                      <th>القطع</th>
                      <th>متوسط التكلفة</th>
                      <th>المجموع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.purchases_by_category.map((c) => (
                      <tr key={c.name}>
                        <td>{c.name}</td>
                        <td className="num">{c.units}</td>
                        <td className="num">{usd(c.average_unit_cost)}</td>
                        <td className="num">{usd(c.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="muted empty-line">ما في مشتريات بهالفترة</p>
              )}
            </section>
            <section className="card">
              <div className="card-head">
                <h3>الشراء مقابل البيع (قطع)</h3>
              </div>
              <BarList
                items={(() => {
                  const names = new Set([...(data.purchases_by_category || []).map((c) => c.name), ...data.by_category.map((c) => c.name)]);
                  return [...names].map((name) => {
                    const bought = data.purchases_by_category?.find((c) => c.name === name)?.units || 0;
                    const sold = data.by_category.find((c) => c.name === name)?.quantity || 0;
                    return { label: name, value: bought, sub: `انشرى ${bought} · انباع ${sold}` };
                  });
                })()}
              />
            </section>
          </div>
        </div>
      )}
    </>
  );
}

function Inventory() {
  const { usd } = useUsd();
  const { data, error, reload } = useAsync(() => api.get('/admin/reports/inventory'), []);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <Skeleton style={{ height: 300 }} />;
  return (
    <>
      <div className="stats-grid">
        <StatCard label="قطع بالمخزون" value={num(data.total_units)} icon="box" tone="dark" sub={`${data.products} منتج`} />
        <StatCard label="قيمة المخزون بالتكلفة" value={usd(data.stock_value_at_cost)} icon="download" />
        <StatCard label="قيمته بسعر البيع" value={usd(data.stock_value_at_price)} icon="receipt" />
        <StatCard label="ربح متوقع" value={usd(data.potential_profit)} icon="chart" tone="gold" sub={`${data.out_of_stock_products} منتج خلص بالكامل`} />
      </div>
      <div className="report-grid two">
        <section className="card">
          <div className="card-head">
            <h3>قربت تخلص (≤ {data.low_stock_threshold})</h3>
            <Link to="/admin/products?stock=low_stock" className="text-link">
              تعديل المخزون
            </Link>
          </div>
          {data.low_stock.length ? (
            <table className="table compact-table">
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>المقاس</th>
                  <th>الكمية</th>
                </tr>
              </thead>
              <tbody>
                {data.low_stock.map((l) => (
                  <tr key={l.product_id + l.size}>
                    <td>
                      <Link to={`/admin/products/${l.product_id}`}>{l.name}</Link>
                    </td>
                    <td>
                      <span className="size-pill">{l.size}</span>
                    </td>
                    <td className={l.stock === 0 ? 'text-danger num' : 'text-warn num'}>{l.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="muted empty-line">كل المقاسات متوفرة بكميات منيحة</p>
          )}
        </section>
        <section className="card">
          <div className="card-head">
            <h3>المخزون حسب الفئة</h3>
          </div>
          <BarList items={data.by_category.map((c) => ({ label: c.name, value: c.units, sub: `قيمة ${usd(c.value_cost)}` }))} />
        </section>
      </div>
    </>
  );
}

export default function Reports() {
  const [query, setQuery] = useQuery();
  const tab = query.tab || 'summary';
  return (
    <div>
      <PageHeader title="التقارير" subtitle="المبيعات والشراء والربح، وحالة المخزون" />
      <Tabs
        value={tab}
        onChange={(v) => setQuery({ tab: v === 'summary' ? undefined : v })}
        tabs={[
          { value: 'summary', label: 'المبيعات والربح' },
          { value: 'inventory', label: 'المخزون' },
        ]}
      />
      <div className="tab-body">{tab === 'summary' ? <Summary /> : <Inventory />}</div>
    </div>
  );
}
