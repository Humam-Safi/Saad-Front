import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api.js';
import { navigate, Link } from '../../lib/router.jsx';
import { SIZES } from '../../lib/format.js';
import { Icon } from '../../components/Icons.jsx';
import { Button, ErrorState, Field, Input, Select, Skeleton, Switch, Textarea, useAsync, useToast, cx } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';
import { ImageDrop, syp } from '../shared.jsx';

const EMPTY = {
  category_id: '',
  name_ar: '',
  name_en: '',
  description_ar: '',
  description_en: '',
  cost_price: '',
  price: '',
  old_price: '',
  status: 'active',
  is_featured: false,
};

export default function ProductForm({ id }) {
  const isNew = !id;
  const { toast, confirm } = useToast();
  const cats = useAsync(() => api.get('/admin/categories'), []);
  const existing = useAsync(() => (isNew ? Promise.resolve(null) : api.get(`/admin/products/${id}`)), [id]);
  const [form, setForm] = useState(EMPTY);
  const [sizes, setSizes] = useState(() => SIZES.map((s) => ({ size: s, on: false, stock: 0 })));
  const [product, setProduct] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [lang, setLang] = useState('ar');
  const [pending, setPending] = useState({ real: null, ai: null }); // files chosen before the product exists

  useEffect(() => {
    const p = existing.data?.product;
    if (!p) return;
    setProduct(p);
    setForm({
      category_id: p.category_id,
      name_ar: p.name_ar,
      name_en: p.name_en || '',
      description_ar: p.description_ar || '',
      description_en: p.description_en || '',
      cost_price: p.cost_price,
      price: p.price,
      old_price: p.old_price ?? '',
      status: p.status,
      is_featured: p.is_featured,
    });
    setSizes(SIZES.map((s) => ({ size: s, on: p.sizes.some((x) => x.size === s), stock: p.sizes.find((x) => x.size === s)?.stock ?? 0 })));
  }, [existing.data]);

  useEffect(() => {
    if (isNew && !form.category_id && cats.data?.data?.length) setForm((f) => ({ ...f, category_id: cats.data.data[0].id }));
  }, [cats.data, isNew, form.category_id]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const price = Number(form.price) || 0;
  const cost = Number(form.cost_price) || 0;
  const old = Number(form.old_price) || 0;
  const discount = old > price && old > 0 ? Math.round(((old - price) / old) * 100) : 0;
  const profit = price - cost;
  const margin = price > 0 ? Math.round((profit / price) * 1000) / 10 : 0;
  const totalStock = useMemo(() => sizes.filter((s) => s.on).reduce((n, s) => n + (Number(s.stock) || 0), 0), [sizes]);

  const save = async (e) => {
    e?.preventDefault();
    const errs = {};
    if (!form.name_ar.trim()) errs.name_ar = 'حقل مطلوب';
    if (!form.category_id) errs.category_id = 'اختار فئة';
    if (form.price === '') errs.price = 'حقل مطلوب';
    if (form.cost_price === '') errs.cost_price = 'حقل مطلوب';
    if (form.old_price !== '' && old <= price) errs.old_price = 'لازم يكون أكبر من سعر المبيع';
    setErrors(errs);
    if (Object.keys(errs).length) return toast('في حقول ناقصة أو غلط', 'error');

    const body = {
      ...form,
      name_en: form.name_en || null,
      description_ar: form.description_ar || null,
      description_en: form.description_en || null,
      cost_price: cost,
      price,
      old_price: form.old_price === '' ? null : old,
      sizes: sizes.filter((s) => s.on).map((s) => ({ size: s.size, stock: Number(s.stock) || 0 })),
    };
    setSaving(true);
    try {
      let res = isNew ? await api.post('/admin/products', body) : await api.patch(`/admin/products/${id}`, body);
      for (const kind of ['real', 'ai']) {
        if (pending[kind]) res = await api.upload(`/admin/products/${res.product.id}/images/${kind}`, pending[kind]);
      }
      setPending({ real: null, ai: null });
      setProduct(res.product);
      toast(isNew ? 'انضاف المنتج' : 'انحفظت التعديلات');
      if (isNew) navigate(`/admin/products/${res.product.id}`, { replace: true });
    } catch (err) {
      if (err.details && typeof err.details === 'object') setErrors(err.details);
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const upload = (kind) => async (file) => {
    if (!product) {
      setPending((p) => ({ ...p, [kind]: file }));
      return;
    }
    const res = await api.upload(`/admin/products/${product.id}/images/${kind}`, file);
    setProduct(res.product);
    toast('انرفعت الصورة');
  };
  const removeImage = (kind) => async () => {
    if (!product) return setPending((p) => ({ ...p, [kind]: null }));
    if (!(await confirm({ title: 'حذف الصورة', message: 'أكيد؟', confirmLabel: 'حذف', danger: true }))) return;
    const res = await api.del(`/admin/products/${product.id}/images/${kind}`);
    setProduct(res.product);
  };
  const previewOf = (kind) => (pending[kind] ? { medium: URL.createObjectURL(pending[kind]) } : product?.images?.[kind]);

  if (existing.error) return <ErrorState error={existing.error} onRetry={existing.reload} />;
  if (!isNew && !product) return <Skeleton style={{ height: 500, borderRadius: 18 }} />;

  return (
    <form onSubmit={save} className="product-form">
      <PageHeader
        back="/admin/products"
        title={isNew ? 'منتج جديد' : form.name_ar || 'تعديل المنتج'}
        subtitle={!isNew && product?.slug ? <span dir="ltr">/product/{product.slug}</span> : 'كل لون بيكون منتج لحاله'}
        actions={
          <>
            {!isNew && product?.status === 'active' && (
              <a href={`/product/${product.slug}`} target="_blank" rel="noreferrer" className="btn btn-ghost btn-md">
                <Icon name="eye" size={18} />
                <span>عرض بالمتجر</span>
              </a>
            )}
            <Button type="submit" loading={saving} icon="check">
              {isNew ? 'إضافة المنتج' : 'حفظ'}
            </Button>
          </>
        }
      />

      <div className="form-layout">
        <div className="form-main">
          <section className="card">
            <div className="card-head">
              <h3>المعلومات</h3>
              <div className="seg seg-sm">
                <button type="button" className={cx(lang === 'ar' && 'is-active')} onClick={() => setLang('ar')}>عربي</button>
                <button type="button" className={cx(lang === 'en' && 'is-active')} onClick={() => setLang('en')}>English</button>
              </div>
            </div>
            {lang === 'ar' ? (
              <>
                <Field label="الاسم" error={errors.name_ar} required>
                  <Input value={form.name_ar} onChange={set('name_ar')} placeholder="هودي سادة بيج" />
                </Field>
                <Field label="الوصف">
                  <Textarea rows={5} value={form.description_ar} onChange={set('description_ar')} placeholder="القماش، القصة، نصائح الغسيل…" />
                </Field>
              </>
            ) : (
              <>
                <Field label="Name" hint="اختياري، بيظهر لما الزبون يختار English" error={errors.name_en}>
                  <Input dir="ltr" value={form.name_en} onChange={set('name_en')} placeholder="Plain Hoodie Beige" />
                </Field>
                <Field label="Description">
                  <Textarea dir="ltr" rows={5} value={form.description_en} onChange={set('description_en')} />
                </Field>
              </>
            )}
          </section>

          <section className="card">
            <div className="card-head">
              <h3>الصور</h3>
              <span className="muted small">JPG / PNG / WEBP · أقل من 4MB</span>
            </div>
            <div className="images-grid">
              <ImageDrop label="الصورة الحقيقية" hint="صورة القطعة الفعلية" image={previewOf('real')} onUpload={upload('real')} onRemove={previewOf('real') ? removeImage('real') : null} />
              <ImageDrop label="صورة الـ AI" hint="تصوّر القطعة ملبوسة" image={previewOf('ai')} onUpload={upload('ai')} onRemove={previewOf('ai') ? removeImage('ai') : null} />
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h3>المقاسات والمخزون</h3>
              <span className="muted small">المجموع: {totalStock} قطعة</span>
            </div>
            <div className="sizes-editor">
              {sizes.map((s, i) => (
                <div key={s.size} className={cx('size-card', s.on && 'is-on')}>
                  <button type="button" className="size-card-toggle" onClick={() => setSizes(sizes.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))}>
                    <span>{s.size}</span>
                    <Icon name={s.on ? 'check' : 'plus'} size={16} />
                  </button>
                  <div className="stepper">
                    <button type="button" disabled={!s.on} onClick={() => setSizes(sizes.map((x, j) => (j === i ? { ...x, stock: Math.max(0, Number(x.stock) - 1) } : x)))}>−</button>
                    <input type="number" min="0" disabled={!s.on} value={s.stock} onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, stock: e.target.value } : x)))} />
                    <button type="button" disabled={!s.on} onClick={() => setSizes(sizes.map((x, j) => (j === i ? { ...x, stock: Number(x.stock) + 1 } : x)))}>+</button>
                  </div>
                </div>
              ))}
            </div>
            <p className="muted small">اضغط على المقاس لتفعيله، وحط عدد القطع المتوفرة منه. المقاس اللي عدده صفر بيظهر للزبون "نفدت الكمية".</p>
          </section>
        </div>

        <aside className="form-side">
          <section className="card">
            <h3>النشر</h3>
            <div className="status-pick">
              <button type="button" className={cx(form.status === 'active' && 'is-active')} onClick={() => set('status')('active')}>
                <Icon name="eye" size={18} /> منشور
              </button>
              <button type="button" className={cx(form.status === 'draft' && 'is-active')} onClick={() => set('status')('draft')}>
                <Icon name="eyeOff" size={18} /> مسودة
              </button>
            </div>
            <Switch checked={form.is_featured} onChange={set('is_featured')} label="منتج مميز (بيظهر بالواجهة)" />
          </section>

          <section className="card">
            <h3>الفئة</h3>
            <Field error={errors.category_id}>
              <Select value={form.category_id} onChange={set('category_id')}>
                {!cats.data?.data?.length && <option value="">ما في فئات</option>}
                {cats.data?.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_ar}
                  </option>
                ))}
              </Select>
            </Field>
            {cats.data && !cats.data.data.length && (
              <Link to="/admin/categories" className="text-link">
                أضف فئة أولاً
              </Link>
            )}
          </section>

          <section className="card">
            <h3>التسعير</h3>
            <Field label="سعر التكلفة (ل.س)" error={errors.cost_price} hint="ما بيظهر للزبون أبداً" required>
              <Input type="number" min="0" value={form.cost_price} onChange={set('cost_price')} />
            </Field>
            <Field label="سعر المبيع (ل.س)" error={errors.price} required>
              <Input type="number" min="0" value={form.price} onChange={set('price')} />
            </Field>
            <Field label="السعر القديم (اختياري)" error={errors.old_price} hint="حطه إذا في خصم، والنسبة بتنحسب لحالها">
              <Input type="number" min="0" value={form.old_price} onChange={set('old_price')} />
            </Field>
            <div className="price-summary">
              <div>
                <span>الخصم</span>
                <strong className={discount ? 'text-sale' : ''}>{discount ? `${discount}%` : '—'}</strong>
              </div>
              <div>
                <span>ربح القطعة</span>
                <strong className={profit >= 0 ? 'text-success' : 'text-danger'}>{price ? syp(profit) : '—'}</strong>
              </div>
              <div>
                <span>الهامش</span>
                <strong>{price ? `${margin}%` : '—'}</strong>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </form>
  );
}
