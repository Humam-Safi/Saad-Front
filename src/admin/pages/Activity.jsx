import { api } from '../../lib/api.js';
import { useQuery, Link } from '../../lib/router.jsx';
import { date } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Empty, ErrorState, Pagination, Select, Skeleton, useAsync, cx } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';
import { DateRange } from '../shared.jsx';

const ACTIONS = {
  'auth.login': ['تسجيل دخول', 'user'],
  'auth.register': ['حساب جديد', 'user'],
  'user.create': ['إضافة مستخدم', 'users'],
  'user.update': ['تعديل مستخدم', 'users'],
  'user.delete': ['حذف مستخدم', 'trash'],
  'user.change_password': ['تغيير كلمة سر', 'settings'],
  'category.create': ['إضافة فئة', 'tag'],
  'category.update': ['تعديل فئة', 'tag'],
  'category.delete': ['حذف فئة', 'trash'],
  'product.create': ['إضافة منتج', 'box'],
  'product.update': ['تعديل منتج', 'edit'],
  'product.stock': ['تعديل مخزون', 'box'],
  'product.image': ['رفع صورة منتج', 'image'],
  'product.duplicate': ['نسخ منتج', 'copy'],
  'product.delete': ['حذف منتج', 'trash'],
  'order_request.create': ['طلب جديد من التطبيق', 'inbox'],
  'order_request.update': ['تحديث طلب', 'inbox'],
  'order_request.convert': ['تحويل طلب لبيعة', 'receipt'],
  'order_request.delete': ['حذف طلب', 'trash'],
  'sale.create': ['تسجيل بيعة', 'receipt'],
  'sale.void': ['إلغاء بيعة', 'ban'],
  'purchase.create': ['تسجيل شراء', 'download'],
  'purchase.void': ['إلغاء شراء', 'ban'],
  'settings.update': ['تعديل الإعدادات', 'settings'],
};

const LINKS = {
  product: (id) => `/admin/products/${id}`,
  sale: (id) => `/admin/sales?open=${id}`,
  purchase: (id) => `/admin/purchases?open=${id}`,
  order_request: (id) => `/admin/orders?open=${id}`,
};

function describe(a) {
  const d = a.details || {};
  const parts = [];
  if (d.name_ar) parts.push(d.name_ar);
  if (d.email) parts.push(d.email);
  if (d.number) parts.push(`#${d.number}`);
  if (d.sale_number) parts.push(`بيعة #${d.sale_number}`);
  if (d.size) parts.push(`مقاس ${d.size} ← ${d.result}`);
  if (d.kind) parts.push(d.kind === 'ai' ? 'صورة AI' : 'صورة حقيقية');
  if (d.usd_rate) parts.push(`سعر الصرف ${d.usd_rate}`);
  if (Array.isArray(d.categories) && d.categories.length) parts.push(d.categories.join('، '));
  if (d.status) parts.push(`الحالة: ${d.status}`);
  return parts.join(' · ');
}

export default function Activity() {
  const [query, setQuery] = useQuery();
  const page = Number(query.page || 1);
  const { data, error, loading, reload } = useAsync(
    () => api.get('/admin/activity', { page, limit: 50, action: query.action, from: query.from, to: query.to }),
    [page, query.action, query.from, query.to],
  );
  return (
    <div>
      <PageHeader title="سجل النشاطات" subtitle="مين عمل شو ووقتيش" />
      <div className="toolbar">
        <Select value={query.action || ''} onChange={(e) => setQuery({ action: e.target.value, page: undefined })}>
          <option value="">كل النشاطات</option>
          <option value="product">المنتجات</option>
          <option value="category">الفئات</option>
          <option value="sale">المبيعات</option>
          <option value="purchase">المشتريات</option>
          <option value="order_request">الطلبات</option>
          <option value="user">المستخدمين</option>
          <option value="auth">الدخول</option>
          <option value="settings">الإعدادات</option>
        </Select>
        <DateRange allowAll value={{ from: query.from || '', to: query.to || '' }} onChange={(r) => setQuery({ from: r.from, to: r.to, page: undefined })} />
      </div>
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 400, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="activity" title="ما في نشاطات" />
      ) : (
        <div className={cx('card', loading && 'is-loading')}>
          <ul className="timeline">
            {data.data.map((a) => {
              const [label, icon] = ACTIONS[a.action] || [a.action, 'activity'];
              const link = a.entity_id && LINKS[a.entity_type]?.(a.entity_id);
              return (
                <li key={a.id}>
                  <span className="timeline-icon">
                    <Icon name={icon} size={16} />
                  </span>
                  <div className="timeline-body">
                    <div>
                      <strong>{label}</strong>
                      {describe(a) && <span className="muted"> — {link ? <Link to={link}>{describe(a)}</Link> : describe(a)}</span>}
                    </div>
                    <small className="muted">
                      {a.user?.name || 'زائر'} · {date(a.created_at, true)}
                    </small>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination meta={data.meta} onChange={(p) => setQuery({ page: p })} />
        </div>
      )}
    </div>
  );
}
