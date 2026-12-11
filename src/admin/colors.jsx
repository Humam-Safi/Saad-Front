import { useState } from 'react';
import { api } from '../lib/api.js';
import { navigate, Link } from '../lib/router.jsx';
import { COLOR_PRESETS, Swatch } from '../components/ColorSwatch.jsx';
import { Button, Field, Input, Modal, useAsync, useToast, cx } from '../components/ui.jsx';

const HEX_RE = /^#[0-9a-f]{6}$/i;

/** Color name + swatch for a product, with quick presets. value = { color_name, color_hex } */
export function ColorFields({ value, onChange, errors = {} }) {
  const [hexText, setHexText] = useState(value.color_hex || '');
  const set = (patch) => onChange({ ...value, ...patch });
  const pick = (c) => {
    setHexText(c.hex);
    set({ color_name: c.name, color_hex: c.hex });
  };
  return (
    <div className="color-fields">
      <div className="color-presets">
        {COLOR_PRESETS.map((c) => (
          <button
            key={c.hex}
            type="button"
            title={c.name}
            aria-label={c.name}
            className={cx('color-preset', value.color_hex?.toLowerCase() === c.hex && 'is-active')}
            onClick={() => pick(c)}
          >
            <Swatch hex={c.hex} size={26} />
          </button>
        ))}
      </div>
      <div className="color-fields-row">
        <Field label="اسم اللون" error={errors.color_name}>
          <Input value={value.color_name || ''} maxLength={40} onChange={(e) => set({ color_name: e.target.value })} placeholder="مثلاً زيتي" />
        </Field>
        <Field label="درجة اللون" error={errors.color_hex}>
          <div className="color-hex">
            <input
              type="color"
              aria-label="اختار درجة اللون"
              value={HEX_RE.test(value.color_hex || '') ? value.color_hex : '#384c40'}
              onChange={(e) => {
                setHexText(e.target.value);
                set({ color_hex: e.target.value });
              }}
            />
            <Input
              dir="ltr"
              value={hexText}
              placeholder="#4a5d3a"
              maxLength={7}
              onChange={(e) => {
                let v = e.target.value.trim();
                if (v && !v.startsWith('#')) v = `#${v}`;
                setHexText(v);
                if (!v) set({ color_hex: '' });
                else if (HEX_RE.test(v)) set({ color_hex: v.toLowerCase() });
              }}
            />
            {value.color_hex && (
              <button type="button" className="color-clear" title="مسح اللون" aria-label="مسح اللون" onClick={() => { setHexText(''); set({ color_hex: '', color_name: '' }); }}>
                ×
              </button>
            )}
          </div>
        </Field>
      </div>
    </div>
  );
}

/** Suggest the new product's name: swap the old color word, or append the new one. */
function suggestName(product, colorName) {
  const base = product.name_ar || '';
  if (!colorName) return base;
  if (product.color_name && base.includes(product.color_name)) return base.replace(product.color_name, colorName);
  return `${base} ${colorName}`;
}

/** "Add the same model in another color": duplicates the product with the new color, then opens it. */
export function NewColorModal({ product, onClose }) {
  const { toast } = useToast();
  const [color, setColor] = useState({ color_name: '', color_hex: '' });
  const [name, setName] = useState(product.name_ar);
  const [nameTouched, setNameTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const changeColor = (c) => {
    setColor(c);
    if (!nameTouched) setName(suggestName(product, c.color_name));
  };
  const submit = async () => {
    if (!name.trim()) return setErrors({ name_ar: 'حقل مطلوب' });
    setSaving(true);
    try {
      const res = await api.post(`/admin/products/${product.id}/duplicate`, {
        name_ar: name.trim(),
        color_name: color.color_name || null,
        color_hex: color.color_hex || null,
      });
      toast('انضاف اللون كمسودة: حط الصور والمخزون وانشره');
      onClose();
      navigate(`/admin/products/${res.product.id}`);
    } catch (e) {
      if (e.details && typeof e.details === 'object') setErrors(e.details);
      toast(e.message, 'error');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title="نفس الموديل بلون تاني"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>إلغاء</Button>
          <Button icon="plus" loading={saving} onClick={submit}>
            إضافة اللون
          </Button>
        </>
      }
    >
      <p className="muted small">
        بينعمل منتج جديد بنفس الفئة والأسعار والشروة والمقاسات (المخزون = 0) كمسودة. بعدها بتحط صوره وعدد كل مقاس.
        {!product.purchase_item_id && ' هالمنتج مو مربوط بشروة، فاربطه بشروة مشان تطلع الألوان مع بعض للزبون.'}
      </p>
      <ColorFields value={color} onChange={changeColor} errors={errors} />
      <Field label="اسم المنتج الجديد" error={errors.name_ar} required>
        <Input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setNameTouched(true);
          }}
        />
      </Field>
    </Modal>
  );
}

/** Other colors of the same model (same batch) — shown in the product form. */
export function BatchColors({ product }) {
  const [adding, setAdding] = useState(false);
  const { data } = useAsync(
    () => (product?.purchase_item_id ? api.get('/admin/products', { batch: product.purchase_item_id, limit: 50, sort: 'oldest' }) : Promise.resolve(null)),
    [product?.purchase_item_id, product?.id],
  );
  if (!product) return null;
  const list = data?.data || [];
  return (
    <div className="batch-colors">
      {product.purchase_item_id ? (
        <>
          <span className="batch-colors-title">ألوان هالموديل (نفس الشروة)</span>
          {list.length > 0 && (
            <ul>
              {list.map((p) => (
                <li key={p.id} className={cx(p.id === product.id && 'is-current')}>
                  <Swatch hex={p.color_hex} image={p.images?.real?.thumb || p.images?.ai?.thumb} label={p.color_name || p.name_ar} size={22} />
                  {p.id === product.id ? (
                    <strong>{p.color_name || p.name_ar}</strong>
                  ) : (
                    <Link to={`/admin/products/${p.id}`}>{p.color_name || p.name_ar}</Link>
                  )}
                  {p.status === 'draft' && <small className="muted">مسودة</small>}
                  {p.total_stock === 0 && <small className="text-danger">نفد</small>}
                </li>
              ))}
            </ul>
          )}
          <p className="muted small">الزبون بيشوف هالألوان كدوائر بصفحة المنتج (المنشور منها بس).</p>
        </>
      ) : (
        <p className="muted small">اربط المنتج بشروة مشان تطلع ألوانه التانية للزبون بصفحة المنتج.</p>
      )}
      <Button type="button" variant="secondary" size="sm" icon="plus" onClick={() => setAdding(true)}>
        أضف لون تاني لهالموديل
      </Button>
      {adding && <NewColorModal product={product} onClose={() => setAdding(false)} />}
    </div>
  );
}
