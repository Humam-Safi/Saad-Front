import { useState } from 'react';
import { api, imageUrl } from '../../lib/api.js';
import { Link } from '../../lib/router.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { Badge, Button, Empty, ErrorState, Field, IconButton, Input, Modal, Skeleton, Switch, useAsync, useToast } from '../../components/ui.jsx';
import { PageHeader } from '../AdminLayout.jsx';
import { ImageDrop } from '../shared.jsx';

function CategoryModal({ category, onClose, onSaved }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ name_ar: category?.name_ar || '', name_en: category?.name_en || '', is_active: category?.is_active ?? true });
  const [current, setCurrent] = useState(category);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      const body = { ...form, name_en: form.name_en || null };
      const res = current ? await api.patch(`/admin/categories/${current.id}`, body) : await api.post('/admin/categories', body);
      toast(current ? 'انحفظت الفئة' : 'انضافت الفئة');
      setCurrent(res.category);
      onSaved();
      onClose();
    } catch (e) {
      setErrors(e.details || {});
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={current ? 'تعديل الفئة' : 'فئة جديدة'}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button onClick={save} loading={saving}>حفظ</Button>
        </>
      }
    >
      <div className="form-grid">
        <Field label="الاسم بالعربي" error={errors.name_ar} required>
          <Input value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} placeholder="هوديز" autoFocus />
        </Field>
        <Field label="الاسم بالإنجليزي" hint="بيستخدم كمان برابط الفئة">
          <Input dir="ltr" value={form.name_en} onChange={(e) => setForm({ ...form, name_en: e.target.value })} placeholder="Hoodies" />
        </Field>
      </div>
      <Switch checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} label="ظاهرة بالمتجر" />
      {current ? (
        <ImageDrop
          label="صورة الفئة (اختياري)"
          image={current.image_url}
          onUpload={async (file) => {
            const res = await api.upload(`/admin/categories/${current.id}/image`, file);
            setCurrent(res.category);
            onSaved();
          }}
          onRemove={
            current.image_url
              ? async () => {
                  const res = await api.del(`/admin/categories/${current.id}/image`);
                  setCurrent(res.category);
                  onSaved();
                }
              : null
          }
        />
      ) : (
        <p className="muted small">بعد ما تحفظ الفئة فيك تضيفلها صورة.</p>
      )}
    </Modal>
  );
}

export default function Categories() {
  const { toast, confirm } = useToast();
  const { data, error, reload, setData } = useAsync(() => api.get('/admin/categories'), []);
  const [editing, setEditing] = useState(undefined);

  const move = async (index, dir) => {
    const list = [...data.data];
    const j = index + dir;
    if (j < 0 || j >= list.length) return;
    [list[index], list[j]] = [list[j], list[index]];
    setData({ data: list });
    try {
      await api.put('/admin/categories/reorder', { ids: list.map((c) => c.id) });
    } catch (e) {
      toast(e.message, 'error');
      reload();
    }
  };
  const toggle = async (c) => {
    try {
      await api.patch(`/admin/categories/${c.id}`, { is_active: !c.is_active });
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };
  const remove = async (c) => {
    if (!(await confirm({ title: 'حذف الفئة', message: `حذف "${c.name_ar}"؟`, confirmLabel: 'حذف', danger: true }))) return;
    try {
      await api.del(`/admin/categories/${c.id}`);
      toast('انحذفت الفئة');
      reload();
    } catch (e) {
      toast(e.message, 'error');
    }
  };

  return (
    <div>
      <PageHeader
        title="الفئات"
        subtitle="هوديز، بناطلين، ستر… رتّبها متل ما بدك تظهر بالمتجر"
        actions={
          <Button icon="plus" onClick={() => setEditing(null)}>
            فئة جديدة
          </Button>
        }
      />
      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : !data ? (
        <Skeleton style={{ height: 300, borderRadius: 18 }} />
      ) : data.data.length === 0 ? (
        <Empty icon="tag" title="ما في فئات" text="الفئات بتساعد الزبون يلاقي اللي بدو ياه" action={<Button onClick={() => setEditing(null)}>فئة جديدة</Button>} />
      ) : (
        <div className="cat-admin-list">
          {data.data.map((c, i) => (
            <div key={c.id} className="cat-admin-row card">
              <div className="cat-order">
                <IconButton icon="chevronUp" size={16} label="لفوق" disabled={i === 0} onClick={() => move(i, -1)} />
                <IconButton icon="chevronDown" size={16} label="لتحت" disabled={i === data.data.length - 1} onClick={() => move(i, 1)} />
              </div>
              <div className="cat-admin-img">{c.image_url ? <img src={imageUrl(c.image_url)} alt="" /> : <LogoMark height={14} />}</div>
              <div className="cat-admin-info">
                <strong>{c.name_ar}</strong>
                <span className="muted" dir="ltr">
                  {c.name_en || '—'} · /{c.slug}
                </span>
              </div>
              <div className="cat-admin-stats">
                <Link to={`/admin/products?category=${c.id}`}>
                  <strong>{c.products_count}</strong> منتج
                </Link>
                <span>
                  <strong>{c.stock_units}</strong> قطعة
                </span>
              </div>
              <button className="status-toggle" onClick={() => toggle(c)}>
                <Badge tone={c.is_active ? 'success' : 'neutral'} dot>
                  {c.is_active ? 'ظاهرة' : 'مخفية'}
                </Badge>
              </button>
              <div className="row-actions">
                <IconButton icon="edit" size={17} label="تعديل" onClick={() => setEditing(c)} />
                <IconButton icon="trash" size={17} label="حذف" onClick={() => remove(c)} />
              </div>
            </div>
          ))}
        </div>
      )}
      {editing !== undefined && <CategoryModal category={editing} onClose={() => setEditing(undefined)} onSaved={reload} />}
    </div>
  );
}
