import { useState } from 'react';
import { api } from '../../lib/api.js';
import { Link, navigate, useQuery } from '../../lib/router.jsx';
import { SIZES } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Badge, Button, Empty, ErrorState, IconButton, Modal, Pagination, Select, Skeleton, Tabs, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';
import { Thumb, ToolbarSearch } from '../shared.jsx';
import { useUsd } from '../../components/MoneyInput.jsx';
import { Swatch } from '../../components/ColorSwatch.jsx';
import { NewColorModal } from '../colors.jsx';

function StockEditor({ product, onClose, onSaved }) {
  const { toast } = useToast();
  const [rows, setRows] = useState(() => SIZES.map((s) => ({ size: s, on: product.sizes.some((x) => x.size === s), stock: product.sizes.find((x) => x.size === s)?.stock ?? 0 })));
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const res = await api.patch(`/admin/products/${product.id}`, { sizes: rows.filter((r) => r.on).map((r) => ({ size: r.size, stock: Number(r.stock) || 0 })) });
      toast('تم تحديث المخزون');
      onSaved(res.product);
      onClose();
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={`المخزون: ${product.name_ar}`}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button onClick={save} loading={saving}>حفظ</Button>
        </>
      }
    >
      <div className="stock-grid">
        {rows.map((r, i) => (
          <div key={r.size} className={cx('stock-row', !r.on && 'is-off')}>
            <button type="button" className={cx('size-toggle', r.on && 'is-on')} onClick={() => setRows(rows.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))}>
              {r.size}
            </button>
            <div className="stepper">
              <button type="button" disabled={!r.on} onClick={() => setRows(rows.map((x, j) => (j === i ? { ...x, stock: Math.max(0, Number(x.stock) - 1) } : x)))}>−</button>
              <input type="number" min="0" disabled={!r.on} value={r.stock} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} />
              <button type="button" disabled={!r.on} onClick={() => setRows(rows.map((x, j) => (j === i ? { ...x, stock: Number(x.stock) + 1 } : x)))}>+</button>
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export default function Products() {
  const { usd } = useUsd();
  const [query, setQuery] = useQuery();
  const { toast, confirm } = useToast();
  const [stockFor, setStockFor] = useState(null);
  const page = Number(query.page || 1);
  const cats = useAsync(() => api.get('/admin/categories'), []);
  const list = useAsync(
    () =>
      api.get('/admin/products', {
        page,
        limit: 20,
        search: query.search,
        category: query.category,
        status: query.status,
        stock: query.stock,
        sort: query.sort || 'newest',
      }),
    [page, query.search, query.category, query.status, query.stock, query.sort],
  );

  const replace = (p) => list.setData((d) => ({ ...d, data: d.data.map((x) => (x.id === p.id ? p : x)) }));

  const [colorFor, setColorFor] = useState(null);
  const duplicate = (p) => setColorFor(p);
  const remove = async (p) => {
    if (!(await confirm({ title: 'حذف المنتج', message: `أكيد بدك تحذف "${p.name_ar}"؟ المبيعات القديمة بتضل محفوظة.`, confirmLabel: 'حذف', danger: true }))) return;
    try {
      await api.del(`/admin/products/${p.id}`);
      toast('انحذف المنتج');
      list.reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const toggleStatus = async (p) => {
    try {
      const res = await api.patch(`/admin/products/${p.id}`, { status: p.status === 'active' ? 'draft' : 'active' });
      replace(res.product);
      toast(res.product.status === 'active' ? 'انتشر المنتج' : 'صار مسودة');
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="المنتجات"
        subtitle={list.data ? `${list.data.meta.total} منتج` : ' '}
        actions={
          <Link to="/admin/products/new" className="btn btn-primary btn-md">
            <Icon name="plus" size={18} />
            <span>منتج جديد</span>
          </Link>
        }
      />
      <Tabs
        value={query.stock || query.status || 'all'}
        onChange={(v) => setQuery({ status: ['active', 'draft'].includes(v) ? v : undefined, stock: ['low_stock', 'out_of_stock'].includes(v) ? v : undefined, page: undefined })}
        tabs={[
          { value: 'all', label: 'الكل' },
          { value: 'active', label: 'منشور' },
          { value: 'draft', label: 'مسودة' },
          { value: 'low_stock', label: 'قربت تخلص' },
          { value: 'out_of_stock', label: 'نفدت' },
        ]}
      />
      <div className="toolbar">
        <ToolbarSearch value={query.search} onChange={(v) => setQuery({ search: v, page: undefined })} placeholder="ابحث بالاسم…" />
        <Select value={query.category || ''} onChange={(e) => setQuery({ category: e.target.value, page: undefined })}>
          <option value="">كل الفئات</option>
          {cats.data?.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_ar}
            </option>
          ))}
        </Select>
        <Select value={query.sort || 'newest'} onChange={(e) => setQuery({ sort: e.target.value })}>
          <option value="newest">الأحدث</option>
          <option value="oldest">الأقدم</option>
          <option value="name">الاسم</option>
          <option value="price_desc">الأغلى</option>
          <option value="price_asc">الأرخص</option>
          <option value="stock_asc">الأقل مخزوناً</option>
          <option value="stock_desc">الأكثر مخزوناً</option>
          <option value="margin_desc">الأعلى ربحاً</option>
        </Select>
      </div>

      {list.error ? (
        <ErrorState error={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <Skeleton style={{ height: 420, borderRadius: 18 }} />
      ) : list.data.data.length === 0 ? (
        <Empty icon="box" title="ما في منتجات" text="ابدأ بإضافة أول منتج" action={<Link to="/admin/products/new" className="btn btn-primary btn-md"><span>منتج جديد</span></Link>} />
      ) : (
        <div className={cx('card table-card', list.loading && 'is-loading')}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>المنتج</th>
                  <th>الفئة</th>
                  <th>السعر</th>
                  <th>التكلفة / الربح</th>
                  <th>المقاسات والمخزون</th>
                  <th>الحالة</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {list.data.data.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/admin/products/${p.id}`} className="cell-product">
                        <Thumb product={p} size={42} />
                        <span>
                          <strong>{p.name_ar}</strong>
                          {(p.color_name || p.color_hex) && (
                            <small className="cell-color">
                              <Swatch hex={p.color_hex} label={p.color_name} size={12} /> {p.color_name}
                            </small>
                          )}
                          {p.name_en && <small className="muted" dir="ltr">{p.name_en}</small>}
                        </span>
                      </Link>
                    </td>
                    <td>
                      {p.category?.name_ar}
                      {p.batch && (
                        <small className="cell-sub">
                          شروة #{p.batch.purchase_number}
                          {p.batch_quantity !== null ? ` · ${p.batch_quantity} قطعة` : ''}
                        </small>
                      )}
                    </td>
                    <td className="num">
                      <strong>{usd(p.price)}</strong>
                      {p.old_price && (
                        <small className="cell-sub">
                          <s>{usd(p.old_price)}</s> <Badge tone="sale">-{p.discount_percent}%</Badge>
                        </small>
                      )}
                    </td>
                    <td className="num">
                      {usd(p.cost_price)}
                      <small className="cell-sub text-success">
                        {usd(p.profit_per_unit, { plus: true })} ({p.margin_percent}%)
                      </small>
                    </td>
                    <td>
                      <button className="stock-cell" onClick={() => setStockFor(p)} title="تعديل المخزون">
                        {p.sizes.length ? (
                          p.sizes.map((s) => (
                            <span key={s.size} className={cx('stock-chip', s.stock === 0 ? 'is-out' : s.stock <= 3 && 'is-low')}>
                              {s.size}
                              <b>{s.stock}</b>
                            </span>
                          ))
                        ) : (
                          <span className="muted">ما في مقاسات</span>
                        )}
                        <Icon name="edit" size={14} />
                      </button>
                    </td>
                    <td>
                      <button className="status-toggle" onClick={() => toggleStatus(p)} title="تغيير الحالة">
                        <Badge tone={p.status === 'active' ? 'success' : 'neutral'} dot>
                          {p.status === 'active' ? 'منشور' : 'مسودة'}
                        </Badge>
                      </button>
                      {p.is_featured && <Icon name="star" size={15} className="text-gold" />}
                    </td>
                    <td>
                      <div className="row-actions">
                        <IconButton icon="edit" size={17} label="تعديل" onClick={() => navigate(`/admin/products/${p.id}`)} />
                        <IconButton icon="copy" size={17} label="لون تاني لنفس الموديل" onClick={() => duplicate(p)} />
                        <IconButton icon="trash" size={17} label="حذف" onClick={() => remove(p)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination meta={list.data.meta} onChange={(p) => setQuery({ page: p })} />
        </div>
      )}
      {colorFor && <NewColorModal product={colorFor} onClose={() => setColorFor(null)} />}
      {stockFor && <StockEditor product={stockFor} onClose={() => setStockFor(null)} onSaved={replace} />}
    </div>
  );
}
