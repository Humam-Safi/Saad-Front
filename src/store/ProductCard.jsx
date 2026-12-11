import { useState } from 'react';
import { Link } from '../lib/router.jsx';
import { imageUrl } from '../lib/api.js';
import { useI18n } from '../lib/i18n.jsx';
import { usePrice } from '../lib/store.jsx';
import { LogoMark } from '../components/Logo.jsx';
import { cx } from '../components/ui.jsx';
import { Swatch } from '../components/ColorSwatch.jsx';

export function ProductImage({ images, alt, prefer = 'real', size = 'thumb', className }) {
  const src = images?.[prefer]?.[size] || images?.real?.[size] || images?.ai?.[size];
  if (!src) {
    return (
      <div className={cx('img-placeholder', className)}>
        <LogoMark height={26} />
      </div>
    );
  }
  return <img src={imageUrl(src)} alt={alt} loading="lazy" className={className} />;
}

export function ProductCard({ product }) {
  const { t } = useI18n();
  const price = usePrice();
  const [hover, setHover] = useState(false);
  const hasBoth = product.images?.real && product.images?.ai;
  return (
    <Link to={`/product/${product.slug}`} className={cx('product-card', !product.in_stock && 'is-sold-out')} onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <div className="product-card-media">
        <ProductImage images={product.images} alt={product.name} prefer={hover && hasBoth ? 'ai' : 'real'} />
        <div className="product-card-badges">
          {!product.in_stock && <span className="chip chip-dark">{t('soldOut')}</span>}
          {product.in_stock && product.discount_percent > 0 && <span className="chip chip-sale">-{product.discount_percent}%</span>}
        </div>
        {hasBoth && <span className="product-card-ai">{hover ? t('aiPhoto') : t('realPhoto')}</span>}
        <div className="product-card-sizes">
          {product.sizes.map((s) => (
            <span key={s.size} className={cx(!s.in_stock && 'is-out')}>
              {s.size}
            </span>
          ))}
        </div>
      </div>
      <div className="product-card-body">
        {product.category && <span className="product-card-cat">{product.category.name}</span>}
        <h3>{product.name}</h3>
        <div className="price-row">
          <span className="price">{price(product.price, product.price_usd)}</span>
          {product.old_price && <span className="price-old">{price(product.old_price, product.old_price_usd)}</span>}
        </div>
        {product.colors?.length > 1 && (
          <div className="card-colors" title={product.colors.map((c) => c.color_name || c.name).join('، ')}>
            {product.colors.slice(0, 5).map((c) => (
              <Swatch key={c.id} hex={c.color_hex} image={c.image} label={c.color_name || c.name} size={14} className={cx(c.is_current && 'is-current')} />
            ))}
            {product.colors.length > 5 && <span>+{product.colors.length - 5}</span>}
            <span className="card-colors-count">
              {product.colors.length} {t('colorsCount')}
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}

export function ProductGridSkeleton({ count = 8 }) {
  return (
    <div className="product-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="product-card is-skeleton">
          <div className="product-card-media skeleton" />
          <div className="product-card-body">
            <div className="skeleton" style={{ height: 12, width: '40%' }} />
            <div className="skeleton" style={{ height: 16, width: '80%', marginTop: 8 }} />
            <div className="skeleton" style={{ height: 14, width: '50%', marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  );
}
