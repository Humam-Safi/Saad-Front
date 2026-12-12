import { api } from '../../lib/api.js';
import { Link } from '../../lib/router.jsx';
import { date, relative, CHANNELS } from '../../lib/format.js';
import { useAuth } from '../../lib/store.jsx';
import { LineChart } from '../../components/charts.jsx';
import { Badge, ErrorState, Skeleton, useAsync } from '../../components/ui.jsx';
import { Icon } from '../../components/Icons.jsx';
import { PageHeader, StatCard } from '../AdminLayout.jsx';
import { useUsd } from '../../components/MoneyInput.jsx';

const ORDER_TONE = { new: 'warn', contacted: 'info', converted: 'success', cancelled: 'neutral' };
const ORDER_LABEL = { new: 'جديد', contacted: 'تم التواصل', converted: 'تم البيع', cancelled: 'ملغي' };

export default function Dashboard() {
  const { user } = useAuth();
  const { usd, short, chart } = useUsd();
  const dash = useAsync(() => api.get('/admin/reports/dashboard'), []);
  const series = useAsync(() => api.get('/admin/reports/summary'), []);

  if (dash.error) return <ErrorState error={dash.error} onRetry={dash.reload} />;
  const d = dash.data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'صباح الخير' : 'مساء الخير';

  return (
    <div className="dashboard">
      <PageHeader
        title={`${greeting}، ${user.name.split(' ')[0]}`}
        subtitle={d ? `هيك ماشي الشغل اليوم، ${date(d.today.date)}` : 'جاري تحميل الأرقام…'}
        actions={
          <>
            <Link to="/admin/sales/new" className="btn btn-primary btn-md">
              <Icon name="plus" size={18} />
              <span>تسجيل بيعة</span>
            </Link>
            <Link to="/admin/products/new" className="btn btn-secondary btn-md">
              <Icon name="box" size={18} />
              <span>منتج جديد</span>
            </Link>
          </>
        }
      />

      {!d ? (
        <div className="stats-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} style={{ height: 128, borderRadius: 18 }} />
          ))}
        </div>
      ) : (
        <div className="stats-grid">
          <StatCard
            label="مبيعات اليوم"
            value={usd(d.today.net.revenue)}
            icon="receipt"
            tone="dark"
            sub={`${d.today.sales.count} بيعة · ${d.today.sales.items_sold} قطعة${d.today.returns.refunds ? ` · مرتجع ${usd(d.today.returns.refunds)}` : ''}`}
          />
          <StatCard label="ربح اليوم" value={usd(d.today.net.profit)} icon="chart" sub={`هامش ${d.today.net.margin_percent}%`} />
          <StatCard label="مبيعات الشهر" value={usd(d.this_month.net.revenue)} icon="calendar" sub={`ربح ${usd(d.this_month.net.profit)}`} />
          <StatCard label="طلبات جديدة" value={d.counts.new_orders} icon="inbox" tone={d.counts.new_orders ? 'accent' : 'default'} sub="بانتظار التواصل">
            {d.counts.new_orders > 0 && (
              <Link to="/admin/orders?status=new" className="stat-link">
                عرض <Icon name="arrowLeft" size={14} />
              </Link>
            )}
          </StatCard>
        </div>
      )}

      <div className="dash-grid">
        <section className="card dash-chart">
          <div className="card-head">
            <div>
              <h3>المبيعات والربح هالشهر</h3>
              {series.data && (
                <p className="muted">
                  {usd(series.data.net.revenue)} مبيعات · {usd(series.data.net.profit)} ربح
                  {series.data.returns.refunds > 0 && ` · بعد ${usd(series.data.returns.refunds)} مرتجعات`}
                </p>
              )}
            </div>
            <Link to="/admin/reports" className="text-link">
              التقارير الكاملة
            </Link>
          </div>
          {series.data ? (
            <LineChart
              {...chart}
              data={series.data.series}
              series={[
                { key: 'net_revenue', label: 'المبيعات', color: '#384c40', area: true },
                { key: 'net_profit', label: 'الربح', color: '#b08d57' },
              ]}
            />
          ) : (
            <Skeleton style={{ height: 240 }} />
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>نظرة سريعة</h3>
          </div>
          {d && (
            <ul className="quick-list">
              <li>
                <Icon name="box" size={18} />
                <span>منتجات منشورة</span>
                <strong>{d.counts.active_products}</strong>
              </li>
              <li>
                <Icon name="edit" size={18} />
                <span>مسودات</span>
                <strong>{d.counts.draft_products}</strong>
              </li>
              <li>
                <Icon name="users" size={18} />
                <span>زبائن مسجلين</span>
                <strong>{d.counts.customers}</strong>
              </li>
              <li>
                <Icon name="star" size={18} />
                <span>
                  <Link to="/admin/reviews">آراء بانتظار المراجعة</Link>
                </span>
                <strong className={d.counts.pending_reviews ? 'text-warn' : ''}>{d.counts.pending_reviews ?? 0}</strong>
              </li>
              <li>
                <Icon name="swap" size={18} />
                <span>
                  <Link to="/admin/returns?tab=damaged">قطع معطوبة على جنب</Link>
                </span>
                <strong className={d.counts.damaged_pending ? 'text-warn' : ''}>{d.counts.damaged_pending ?? 0}</strong>
              </li>
              <li>
                <Icon name="alert" size={18} />
                <span>مقاسات قربت تخلص</span>
                <strong className={d.counts.low_stock_sizes ? 'text-warn' : ''}>{d.counts.low_stock_sizes}</strong>
              </li>
              <li>
                <Icon name="download" size={18} />
                <span>مشتريات الشهر</span>
                <strong>{short(d.this_month.purchases.total)}</strong>
              </li>
            </ul>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>آخر الطلبات</h3>
            <Link to="/admin/orders" className="text-link">
              الكل
            </Link>
          </div>
          {d?.recent_order_requests?.length ? (
            <ul className="feed">
              {d.recent_order_requests.map((o) => (
                <li key={o.id}>
                  <Link to={`/admin/orders?open=${o.id}`} className="feed-row">
                    <div>
                      <strong>
                        #{o.number} · {o.customer_name}
                      </strong>
                      <span className="muted">{relative(o.created_at)}</span>
                    </div>
                    <div className="feed-end">
                      <span>{usd(o.subtotal)}</span>
                      <Badge tone={ORDER_TONE[o.status]}>{ORDER_LABEL[o.status]}</Badge>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted empty-line">ما في طلبات لسا</p>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>آخر المبيعات</h3>
            <Link to="/admin/sales" className="text-link">
              الكل
            </Link>
          </div>
          {d?.recent_sales?.length ? (
            <ul className="feed">
              {d.recent_sales.map((s) => (
                <li key={s.id}>
                  <Link to={`/admin/sales?open=${s.id}`} className="feed-row">
                    <div>
                      <strong>
                        #{s.number} · {s.customer_name || 'زبون'}
                      </strong>
                      <span className="muted">
                        {CHANNELS[s.channel]} · {relative(s.sold_at)}
                      </span>
                    </div>
                    <div className="feed-end">
                      <span>{usd(s.total_revenue)}</span>
                      <small className="text-success">{short(s.profit, { plus: true })}</small>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted empty-line">ما في مبيعات لسا</p>
          )}
        </section>

        <section className="card">
          <div className="card-head">
            <h3>قربت تخلص</h3>
            <Link to="/admin/products?stock=low_stock" className="text-link">
              الكل
            </Link>
          </div>
          {d?.low_stock?.length ? (
            <ul className="feed">
              {d.low_stock.map((l) => (
                <li key={l.product_id + l.size}>
                  <Link to={`/admin/products/${l.product_id}`} className="feed-row">
                    <div>
                      <strong>{l.name}</strong>
                      <span className="muted">مقاس {l.size}</span>
                    </div>
                    <Badge tone={l.stock === 0 ? 'danger' : 'warn'}>{l.stock === 0 ? 'خلص' : `${l.stock} قطع`}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted empty-line">المخزون تمام 👌</p>
          )}
          <Link to="/admin/products?stock=low_stock" className="btn btn-ghost btn-sm full-width-btn">
            <Icon name="box" size={16} />
            <span>تعديل المخزون</span>
          </Link>
        </section>
      </div>
    </div>
  );
}
