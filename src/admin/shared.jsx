import { useEffect, useRef, useState } from 'react';
import { api, imageUrl } from '../lib/api.js';
import { isoDay, SIZES } from '../lib/format.js';
import { Icon } from '../components/Icons.jsx';
import { LogoMark } from '../components/Logo.jsx';
import { Button, Input, IconButton, Select, Spinner, cx, useDebounced, useToast } from '../components/ui.jsx';
import { MoneyInput, useUsd } from '../components/MoneyInput.jsx';

/* ---------- Date range with presets ---------- */
export const RANGE_PRESETS = [
  { key: 'today', label: 'اليوم', range: () => ({ from: isoDay(), to: isoDay() }) },
  { key: '7d', label: '7 أيام', range: () => ({ from: isoDay(-6), to: isoDay() }) },
  { key: 'month', label: 'هالشهر', range: () => ({ from: isoDay().slice(0, 8) + '01', to: isoDay() }) },
  { key: '30d', label: '30 يوم', range: () => ({ from: isoDay(-29), to: isoDay() }) },
  { key: 'year', label: 'هالسنة', range: () => ({ from: isoDay().slice(0, 5) + '01-01', to: isoDay() }) },
];

export function DateRange({ value, onChange, allowAll = false }) {
  const active = RANGE_PRESETS.find((p) => {
    const r = p.range();
    return r.from === value.from && r.to === value.to;
  });
  return (
    <div className="date-range">
      <div className="seg">
        {allowAll && (
          <button className={cx(!value.from && !value.to && 'is-active')} onClick={() => onChange({ from: '', to: '' })}>
            الكل
          </button>
        )}
        {RANGE_PRESETS.map((p) => (
          <button key={p.key} className={cx(active?.key === p.key && 'is-active')} onClick={() => onChange(p.range())}>
            {p.label}
          </button>
        ))}
      </div>
      <div className="date-inputs">
        <Icon name="calendar" size={16} />
        <input type="date" value={value.from || ''} max={value.to || undefined} onChange={(e) => onChange({ ...value, from: e.target.value })} />
        <span>←</span>
        <input type="date" value={value.to || ''} min={value.from || undefined} onChange={(e) => onChange({ ...value, to: e.target.value })} />
      </div>
    </div>
  );
}

/* ---------- Image upload box ---------- */
export function ImageDrop({ label, hint, image, onUpload, onRemove, maxMb = 4 }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const { toast } = useToast();
  const pick = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('اختار ملف صورة', 'error');
    if (file.size > maxMb * 1024 * 1024) return toast(`حجم الصورة لازم يكون أقل من ${maxMb}MB`, 'error');
    setBusy(true);
    try {
      await onUpload(file);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  const src = image?.medium || image?.original || (typeof image === 'string' ? image : null);
  return (
    <div className="image-drop-wrap">
      {label && <span className="field-label">{label}</span>}
      <div
        className={cx('image-drop', drag && 'is-drag', src && 'has-image')}
        onClick={() => !busy && ref.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          pick(e.dataTransfer.files?.[0]);
        }}
      >
        {src ? (
          <img src={imageUrl(src)} alt="" />
        ) : (
          <div className="image-drop-empty">
            <Icon name="upload" size={26} />
            <span>اسحب صورة لهون أو اضغط للاختيار</span>
            {hint && <small>{hint}</small>}
          </div>
        )}
        {busy && (
          <div className="image-drop-busy">
            <Spinner />
          </div>
        )}
        {src && !busy && (
          <div className="image-drop-actions" onClick={(e) => e.stopPropagation()}>
            <IconButton icon="upload" label="تغيير" size={16} onClick={() => ref.current?.click()} />
            {onRemove && <IconButton icon="trash" label="حذف" size={16} onClick={() => onRemove()} />}
          </div>
        )}
        <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            pick(file);
          }}
        />
      </div>
    </div>
  );
}

/* ---------- Product search picker (sales & purchases) ---------- */
export function ProductPicker({ onPick, placeholder = 'ابحث عن منتج بالاسم…' }) {
  const { usd } = useUsd();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const dq = useDebounced(q, 250);
  const boxRef = useRef(null);
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    api
      .get('/admin/products', { search: dq || undefined, limit: 8 })
      .then((r) => setItems(r.data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [dq, open]);
  useEffect(() => {
    const h = (e) => !boxRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  return (
    <div className="picker" ref={boxRef}>
      <div className="picker-input">
        <Icon name="search" size={17} />
        <input value={q} placeholder={placeholder} onFocus={() => setOpen(true)} onChange={(e) => setQ(e.target.value)} />
        {loading && <Spinner size={14} />}
      </div>
      {open && (
        <ul className="picker-list">
          {items.length === 0 && !loading && <li className="picker-empty">ما في نتائج</li>}
          {items.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => {
                  onPick(p);
                  setOpen(false);
                  setQ('');
                }}
              >
                <Thumb product={p} />
                <span className="picker-name">
                  <strong>{p.name_ar}</strong>
                  <small>
                    {usd(p.price)} · مخزون {p.total_stock}
                  </small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Thumb({ product, size = 40 }) {
  const src = product?.images?.real?.thumb || product?.images?.ai?.thumb;
  return (
    <span className="thumb" style={{ width: size, height: size * 1.2 }}>
      {src ? <img src={imageUrl(src)} alt="" /> : <LogoMark height={size * 0.3} />}
    </span>
  );
}

/* ---------- Line items editor (sales / purchases) ---------- */
export function LineItems({ lines, setLines, priceKey = 'unit_price', priceLabel = 'سعر القطعة' }) {
  const { usd } = useUsd();
  const update = (i, patch) => setLines(lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
  const remove = (i) => setLines(lines.filter((_, idx) => idx !== i));
  const add = (p) => {
    const firstSize = p.sizes.find((s) => s.stock > 0)?.size || p.sizes[0]?.size || 'M';
    setLines([...lines, { product: p, size: firstSize, quantity: 1, [priceKey]: priceKey === 'unit_cost' ? p.cost_price : p.price }]);
  };
  return (
    <div className="line-items">
      <ProductPicker onPick={add} />
      {lines.length > 0 && (
        <div className="table-wrap">
          <table className="table line-table">
            <thead>
              <tr>
                <th>المنتج</th>
                <th>المقاس</th>
                <th>الكمية</th>
                <th>{priceLabel}</th>
                <th>المجموع</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => {
                const stock = l.product.sizes.find((s) => s.size === l.size)?.stock;
                return (
                  <tr key={i}>
                    <td>
                      <div className="cell-product">
                        <Thumb product={l.product} size={32} />
                        <span>{l.product.name_ar}</span>
                      </div>
                    </td>
                    <td>
                      <Select value={l.size} onChange={(e) => update(i, { size: e.target.value })} className="select-sm">
                        {(priceKey === 'unit_cost' ? SIZES : l.product.sizes.map((s) => s.size)).map((s) => {
                          const st = l.product.sizes.find((x) => x.size === s)?.stock;
                          return (
                            <option key={s} value={s}>
                              {s}
                              {st !== undefined ? ` (${st})` : ''}
                            </option>
                          );
                        })}
                      </Select>
                    </td>
                    <td>
                      <Input
                        type="number"
                        min="1"
                        className="input-sm"
                        value={l.quantity}
                        onChange={(e) => update(i, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                      />
                      {priceKey === 'unit_price' && stock !== undefined && l.quantity > stock && <small className="cell-warn">المتوفر {stock}</small>}
                    </td>
                    <td>
                      <MoneyInput size="sm" value={l[priceKey]} onChange={(v) => update(i, { [priceKey]: v })} />
                    </td>
                    <td className="num">{usd((Number(l[priceKey]) || 0) * l.quantity)}</td>
                    <td>
                      <IconButton icon="trash" size={16} label="حذف" onClick={() => remove(i)} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function ToolbarSearch({ value, onChange, placeholder = 'بحث…' }) {
  const [v, setV] = useState(value || '');
  const d = useDebounced(v, 350);
  useEffect(() => {
    if ((d || '') !== (value || '')) onChange(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);
  return (
    <div className="toolbar-search">
      <Icon name="search" size={17} />
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
      {v && (
        <button onClick={() => setV('')} aria-label="مسح">
          <Icon name="close" size={14} />
        </button>
      )}
    </div>
  );
}

export { Button };
