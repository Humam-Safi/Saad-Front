import { useEffect, useState } from 'react';
import { api, imageUrl } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { Link, navigate } from '../../lib/router.jsx';
import { useCart, usePrice } from '../../lib/store.jsx';
import { Icon } from '../../components/Icons.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { Button, ErrorState, Skeleton, useAsync, useToast, cx } from '../../components/ui.jsx';
import { ProductCard } from '../ProductCard.jsx';
import { Swatch } from '../../components/ColorSwatch.jsx';
import NotFound from './NotFound.jsx';

export default function Product({ slug }) {
  const { t, lang } = useI18n();
  const price = usePrice();
  const { add, setOpen } = useCart();
  const { toast } = useToast();
  const { data, error, loading, reload } = useAsync(() => api.get(`/products/${encodeURIComponent(slug)}`, { lang }), [slug, lang]);
  const [view, setView] = useState('real');
  const [size, setSize] = useState(null);
  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [sizeError, setSizeError] = useState(false);
  const [hoverColor, setHoverColor] = useState(null);

  useEffect(() => {
    // The chosen size is kept when switching color, if the new color has it in stock.
    setQty(1);
    setView('real');
    setHoverColor(null);
  }, [slug]);
  useEffect(() => {
    const sizes = data?.data?.sizes;
    if (sizes && size && !sizes.some((s) => s.size === size && s.in_stock)) setSize(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);
  useEffect(() => {
    if (data?.data) document.title = `${data.data.name} | صاد SAAD`;
    return () => {
      document.title = 'صاد | SAAD';
    };
  }, [data]);

  if (error?.status === 404) return <NotFound />;
  if (error) return <div className="container section"><ErrorState error={error} onRetry={reload} retryLabel={t('retry')} /></div>;
  if (loading && !data) {
    return (
      <div className="container product-page">
        <Skeleton className="product-gallery-skeleton" />
        <div className="product-info">
          <Skeleton style={{ height: 14, width: 100 }} />
          <Skeleton style={{ height: 36, width: '70%', marginTop: 16 }} />
          <Skeleton style={{ height: 24, width: 160, marginTop: 16 }} />
          <Skeleton style={{ height: 120, marginTop: 32 }} />
        </div>
      </div>
    );
  }

  const p = data.data;
  const images = p.images || {};
  const hasBoth = images.real && images.ai;
  const shown = images[view] || images.real || images.ai;
  const selected = p.sizes.find((s) => s.size === size);
  const colors = p.colors || [];
  const current = colors.find((c) => c.is_current);
  const colorLabel = (c) => c?.color_name || c?.name;
  const switching = loading && data?.data?.slug !== slug;

  const onAdd = async () => {
    if (!size) {
      setSizeError(true);
      return;
    }
    setAdding(true);
    try {
      await add(p.id, size, qty);
      toast(t('added'));
      setOpen(true);
    } catch (e) {
      toast(e.message, 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="product-wrap">
      <div className="container breadcrumbs">
        <Link to="/">{t('home')}</Link>
        <Icon name="chevronLeft" size={14} className="flip-ltr" />
        <Link to="/shop">{t('shop')}</Link>
        {p.category && (
          <>
            <Icon name="chevronLeft" size={14} className="flip-ltr" />
            <Link to={`/shop?category=${p.category.slug}`}>{p.category.name}</Link>
          </>
        )}
      </div>

      <div className={cx('container product-page', switching && 'is-switching')}>
        <div className="product-gallery">
          <div className="product-gallery-main">
            {shown ? <img src={imageUrl(shown.large)} alt={p.name} /> : <div className="img-placeholder"><LogoMark height={60} /></div>}
            {p.discount_percent > 0 && p.in_stock && <span className="chip chip-sale chip-lg">-{p.discount_percent}%</span>}
            {!p.in_stock && <span className="chip chip-dark chip-lg">{t('soldOut')}</span>}
          </div>
          {hasBoth && (
            <div className="view-toggle" role="tablist">
              <button className={cx(view === 'real' && 'is-active')} onClick={() => setView('real')}>
                <img src={imageUrl(images.real.thumb)} alt="" />
                <span>
                  <Icon name="image" size={16} /> {t('realPhoto')}
                </span>
              </button>
              <button className={cx(view === 'ai' && 'is-active')} onClick={() => setView('ai')}>
                <img src={imageUrl(images.ai.thumb)} alt="" />
                <span>
                  <Icon name="sparkle" size={16} /> {t('aiPhoto')}
                </span>
              </button>
            </div>
          )}
        </div>

        <div className="product-info">
          {p.category && <span className="kicker">{p.category.name}</span>}
          <h1>{p.name}</h1>
          <div className="price-row price-row-lg">
            <span className="price">{price(p.price, p.price_usd)}</span>
            {p.old_price && <span className="price-old">{price(p.old_price, p.old_price_usd)}</span>}
            {p.discount_percent > 0 && (
              <span className="save-tag">
                {t('save')} <bdi dir="ltr">{p.discount_percent}%</bdi>
              </span>
            )}
          </div>

          {colors.length > 1 && (
            <div className="color-picker">
              <div className="size-picker-head">
                <span>
                  {t('color')}: <strong>{colorLabel(hoverColor || current) || '—'}</strong>
                </span>
                <span className="muted">
                  {colors.length} {t('colorsCount')}
                </span>
              </div>
              <div className="color-options" role="radiogroup" aria-label={t('color')} onMouseLeave={() => setHoverColor(null)}>
                {colors.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={c.is_current}
                    aria-label={`${colorLabel(c)}${c.in_stock ? '' : ` (${t('soldOut')})`}`}
                    title={`${colorLabel(c)}${c.in_stock ? '' : ` · ${t('soldOut')}`}`}
                    className={cx('color-option', c.is_current && 'is-active', !c.in_stock && 'is-out')}
                    onMouseEnter={() => setHoverColor(c)}
                    onFocus={() => setHoverColor(c)}
                    onBlur={() => setHoverColor(null)}
                    onClick={() => !c.is_current && navigate(`/product/${c.slug}`, { replace: true })}
                  >
                    <Swatch hex={c.color_hex} image={c.image} label={colorLabel(c)} size={36} />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={cx('size-picker', sizeError && 'has-error')}>
            <div className="size-picker-head">
              <span>{t('chooseSize')}</span>
              {selected?.low_stock && <span className="low-stock"><Icon name="alert" size={14} /> {t('lowStock')}</span>}
            </div>
            <div className="size-picker-grid">
              {p.sizes.map((s) => (
                <button
                  key={s.size}
                  className={cx('size-option', size === s.size && 'is-active', !s.in_stock && 'is-out')}
                  disabled={!s.in_stock}
                  onClick={() => {
                    setSize(s.size);
                    setSizeError(false);
                  }}
                >
                  {s.size}
                </button>
              ))}
            </div>
            {sizeError && <span className="field-error">{t('chooseSize')}</span>}
          </div>

          <div className="buy-row">
            <div className="qty qty-lg">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="-">−</button>
              <span>{qty}</span>
              <button onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="+">+</button>
            </div>
            <Button size="lg" block icon="bag" loading={adding} disabled={!p.in_stock} onClick={onAdd}>
              {p.in_stock ? t('addToCart') : t('soldOut')}
            </Button>
          </div>

          <ul className="product-perks">
            <li><Icon name="truck" size={18} /> {t('freeDelivery')}: {t('freeDeliveryText')}</li>
            <li><Icon name="cash" size={18} /> {t('cod')}</li>
          </ul>

          {p.description && (
            <div className="product-desc">
              <h3>{t('description')}</h3>
              {p.description.split('\n').map((line, i) => (
                <p key={i}>{line}</p>
              ))}
            </div>
          )}
        </div>
      </div>

      {data.related?.length > 0 && (
        <section className="section container">
          <div className="section-head">
            <h2>{t('related')}</h2>
          </div>
          <div className="product-grid">
            {data.related.slice(0, 4).map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
