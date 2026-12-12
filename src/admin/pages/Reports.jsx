import { api } from '../../lib/api.js';
import { useQuery, Link } from '../../lib/router.jsx';
import { CHANNELS, num, isoDay } from '../../lib/format.js';
import { BarList, Donut, LineChart } from '../../components/charts.jsx';
import { Badge, Empty, ErrorState, Select, Skeleton, Tabs, useAsync, cx } from '../../components/ui.jsx';
import { PageHeader, StatCard } from '../AdminLayout.jsx';
import { DateRange, Thumb, ToolbarSearch } from '../shared.jsx';
import { Swatch } from '../../components/ColorSwatch.jsx';
import { date } from '../../lib/format.js';
import { useUsd } from '../../components/MoneyInput.jsx';
import { Icon } from '../../components/Icons.jsx';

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
            <StatCard label="المبيعات" value={usd(data.net.revenue)} icon="receipt" tone="dark" change={data.previous_period.change_percent.revenue} sub={`${data.sales.count} بيعة · ${data.sales.items_sold} قطعة${data.returns.refunds ? ` · بعد المرتجعات` : ''}`} />
            <StatCard label="تكلفة البضاعة المباعة" value={usd(data.sales.cost_of_goods)} icon="box" sub={data.sales.discounts ? `خصومات ${usd(data.sales.discounts)}` : 'حسب سعر التكلفة وقت البيع'} />
            <StatCard label="الربح" value={usd(data.net.profit)} icon="chart" tone="gold" change={data.previous_period.change_percent.profit} sub={`هامش ${data.net.margin_percent}% · متوسط البيعة ${usd(data.sales.average_sale)}`} />
            <StatCard label="المشتريات" value={usd(data.purchases.total)} icon="download" change={data.previous_period.change_percent.purchases} sub={`${data.purchases.count} عملية · ${data.purchases.items} قطعة`} />
          </div>

          {(data.returns.count > 0 || data.damaged.from_stock_items > 0 || data.damaged.repaired_items > 0) && (
            <section className="card returns-strip">
              <div className="card-head">
                <h3>المرتجعات والمعطوب بالفترة</h3>
                <Link to="/admin/returns" className="text-link">التفاصيل</Link>
              </div>
              <div className="returns-strip-grid">
                <div>
                  <span>قبل المرتجعات</span>
                  <strong>{usd(data.sales.revenue)}</strong>
                  <small>ربح {usd(data.sales.profit)}</small>
                </div>
                <div>
                  <span>مرجّع للزبائن</span>
                  <strong className="text-sale">{usd(-data.returns.refunds)}</strong>
                  <small>{data.returns.count} مرتجع</small>
                </div>
                <div>
                  <span>رجع للمخزن</span>
                  <strong>{data.returns.restocked_items} قطعة</strong>
                  <small>تكلفتها رجعت للربح {usd(data.returns.restocked_cost)}</small>
                </div>
                <div>
                  <span>معطوب</span>
                  <strong>{data.returns.damaged_items + data.damaged.from_stock_items} قطعة</strong>
                  <small>
                    {data.returns.damaged_items} من مرتجعات · {data.damaged.from_stock_items} من المخزن ({usd(-data.damaged.from_stock_loss)})
                  </small>
                </div>
                {data.damaged.repaired_items > 0 && (
                  <div>
                    <span>تصلّح ورجع للمخزن</span>
                    <strong>{data.damaged.repaired_items} قطعة</strong>
                    <small>{usd(data.damaged.repaired_value, { plus: true })}</small>
                  </div>
                )}
              </div>
            </section>
          )}

          <div className="cash-strip card">
            <div>
              <span className="muted">صافي الكاش بالفترة (المبيعات − المرتجعات − المشتريات)</span>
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
                { key: 'net_revenue', label: 'المبيعات', color: '#384c40', area: true },
                { key: 'net_profit', label: 'الربح', color: '#b08d57' },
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

function BatchCard({ b }) {
  const { usd } = useUsd();
  const pct = Math.min(100, b.recovered_percent);
  return (
    <article className={cx('card batch-card', b.break_even_reached && 'is-recovered')}>
      <header className="batch-card-head">
        <div>
          <h3>
            شروة <Link to={`/admin/purchases?open=${b.purchase_id}`}>#{b.purchase_number}</Link> · {b.category_name}
          </h3>
          <span className="muted small">
            {date(b.purchased_at)}
            {b.supplier ? ` · ${b.supplier}` : ''} · {b.quantity} قطعة × {usd(b.unit_cost)}
          </span>
        </div>
        {b.break_even_reached ? (
          <Badge tone="success" dot>رجع رأس المال</Badge>
        ) : (
          <Badge tone="warn" dot>{b.pieces_to_break_even != null ? `باقي ${b.pieces_to_break_even} قطعة` : 'ما في منتجات'}</Badge>
        )}
      </header>

      <div className="batch-progress" title={`${b.recovered_percent}% من رأس المال`}>
        <div className="batch-progress-bar">
          <i style={{ width: `${pct}%` }} />
        </div>
        <div className="batch-progress-legend">
          <span>
            رجع <strong>{usd(b.revenue)}</strong> من {usd(b.capital)}
          </span>
          <strong>{b.recovered_percent}%</strong>
        </div>
      </div>

      <div className={cx('batch-goal', b.break_even_reached ? 'is-profit' : 'is-pending')}>
        {b.break_even_reached ? (
          <>
            <span>ربح فوق رأس المال</span>
            <strong>{usd(b.profit_after_capital)}</strong>
            <small>≈ {b.profit_pieces} قطعة ربح صافي</small>
          </>
        ) : (
          <>
            <span>لحتى يرجع رأس المال</span>
            <strong>{b.pieces_to_break_even != null ? `${b.pieces_to_break_even} قطعة` : '؟'}</strong>
            <small>
              باقي {usd(b.to_recover)}
              {b.expected_price > 0 ? ` · على سعر ~${usd(b.expected_price)} للقطعة` : ' · اربط منتجات بالشروة لنحسب كم قطعة'}
            </small>
          </>
        )}
      </div>

      <dl className="batch-stats">
        <div>
          <dt>انباع</dt>
          <dd>
            {b.sold_units} <small>/ {b.quantity}</small>
          </dd>
          {b.returned_units > 0 && <small className="muted">بعد {b.returned_units} مرتجع</small>}
        </div>
        <div>
          <dt>ربح القطع المباعة</dt>
          <dd className={b.gross_profit >= 0 ? 'text-success' : 'text-danger'}>{usd(b.gross_profit)}</dd>
          {b.sold_units > 0 && <small className="muted">متوسط البيع {usd(b.average_price)}</small>}
        </div>
        <div>
          <dt>بالمخزن</dt>
          <dd>{b.stock_units}</dd>
          {b.expected_price > 0 && <small className="muted">إذا انباع الباقي: ربح {usd(b.projected_profit)}</small>}
        </div>
      </dl>

      {(b.unlinked_units > 0 || b.damaged_units > 0) && (
        <ul className="batch-notes">
          {b.unlinked_units > 0 && (
            <li>
              <Icon name="alert" size={14} /> {b.unlinked_units} قطعة من الشروة لسا مو مربوطة بمنتج
              <Link to={`/admin/products/new?category=${b.category_id}&batch=${b.purchase_item_id}`}>أضف منتج</Link>
            </li>
          )}
          {b.damaged_units > 0 && (
            <li>
              <Icon name="swap" size={14} /> {b.damaged_units} قطعة معطوبة (تكلفتها {usd(b.damaged_cost)})
            </li>
          )}
        </ul>
      )}

      {b.products.length > 0 ? (
        <ul className="batch-products-list">
          {b.products.map((p) => (
            <li key={p.id}>
              <Swatch hex={p.color_hex} label={p.color_name || p.name} size={16} />
              <Link to={`/admin/products/${p.id}`}>{p.color_name || p.name}</Link>
              {p.status === 'draft' && <small className="muted">مسودة</small>}
              <span className="batch-product-nums">
                انباع {p.sold} · بالمخزن {p.stock}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">ما في منتجات مربوطة بهالشروة، فما في مبيعات منها.</p>
      )}
    </article>
  );
}

function Batches() {
  const { usd } = useUsd();
  const [query, setQuery] = useQuery();
  const cats = useAsync(() => api.get('/admin/categories'), []);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/reports/batches', { category_id: query.category, status: query.bstatus, search: query.search }),
    [query.category, query.bstatus, query.search],
  );
  const t = data?.totals;
  return (
    <>
      <div className="toolbar">
        <Select value={query.category || ''} onChange={(e) => setQuery({ category: e.target.value })}>
          <option value="">كل الفئات</option>
          {(cats.data?.data || []).map((c) => (
            <option key={c.id} value={c.id}>{c.name_ar}</option>
          ))}
        </Select>
        <Select value={query.bstatus || ''} onChange={(e) => setQuery({ bstatus: e.target.value })}>
          <option value="">كل الشروات</option>
          <option value="open">لسا ما رجع رأس مالها</option>
          <option value="recovered">رجع رأس مالها</option>
        </Select>
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v })} placeholder="المورد، رقم الشروة أو المنتج" />
      </div>
      {t && (
        <div className="stats-grid">
          <StatCard label="رأس مال الشروات" value={usd(t.capital)} icon="download" tone="dark" sub={`${t.batches} شروة · ${t.recovered_batches} رجع رأس مالها`} />
          <StatCard label="رجع من البيع" value={usd(t.revenue)} icon="receipt" sub={`${t.sold_units} قطعة انباعت`} />
          <StatCard label="باقي لتحقيق رأس المال" value={usd(t.to_recover)} icon="chart" />
          <StatCard label="ربح فوق رأس المال" value={usd(t.profit_after_capital)} icon="cash" tone="gold" sub={`إذا انباع الباقي: ${usd(t.projected_profit)}`} />
        </div>
      )}
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 320, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="download" title="ما في شروات" text="الشروة بتنعمل من المشتريات (شراء فئة بعدد معيّن)، وبعدين بتربط منتجاتها فيها" action={<Link to="/admin/purchases" className="btn btn-secondary btn-md"><span>المشتريات</span></Link>} />
      ) : (
        <div className={cx('batch-grid', loading && 'is-loading')}>
          {data.data.map((b) => (
            <BatchCard key={b.purchase_item_id} b={b} />
          ))}
        </div>
      )}
    </>
  );
}

export default function Reports() {
  const [query, setQuery] = useQuery();
  const tab = query.tab || 'summary';
  return (
    <div>
      <PageHeader title="التقارير" subtitle="المبيعات والشراء والربح، الشروات، وحالة المخزون" />
      <Tabs
        value={tab}
        onChange={(v) => setQuery({ tab: v === 'summary' ? undefined : v })}
        tabs={[
          { value: 'summary', label: 'المبيعات والربح' },
          { value: 'batches', label: 'الشروات' },
          { value: 'inventory', label: 'المخزون' },
        ]}
      />
      <div className="tab-body">{tab === 'summary' ? <Summary /> : tab === 'batches' ? <Batches /> : <Inventory />}</div>
    </div>
  );
}
