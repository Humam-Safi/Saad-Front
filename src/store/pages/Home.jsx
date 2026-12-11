import { api } from '../../lib/api.js';
import { useI18n } from '../../lib/i18n.jsx';
import { Link } from '../../lib/router.jsx';
import { useSettings } from '../../lib/store.jsx';
import { Icon } from '../../components/Icons.jsx';
import { LogoMark } from '../../components/Logo.jsx';
import { useAsync } from '../../components/ui.jsx';
import { ProductCard, ProductGridSkeleton, ProductImage } from '../ProductCard.jsx';
import { imageUrl } from '../../lib/api.js';
import { ReviewsStrip } from './Reviews.jsx';

function Section({ kicker, title, link, linkLabel, children }) {
  return (
    <section className="section container">
      <div className="section-head">
        <div>
          {kicker && <span className="kicker">{kicker}</span>}
          <h2>{title}</h2>
        </div>
        {link && (
          <Link to={link} className="link-arrow">
            {linkLabel} <Icon name="arrowLeft" size={18} className="flip-ltr" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  const { t, lang } = useI18n();
  const { settings } = useSettings();
  const latest = useAsync(() => api.get('/products', { limit: 8, sort: 'newest', lang }), [lang]);
  const sale = useAsync(() => api.get('/products', { limit: 4, on_sale: true, in_stock: true, sort: 'discount', lang }), [lang]);
  const featured = useAsync(() => api.get('/products', { limit: 1, featured: true, in_stock: true, lang }), [lang]);
  const cats = useAsync(() => api.get('/categories', { lang }), [lang]);

  const hero = featured.data?.data?.[0] || latest.data?.data?.[0];
  const heroTitle = t('heroTitle').split('\n');

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-pattern" aria-hidden="true">
          <LogoMark height={520} />
        </div>
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="kicker kicker-light">{t('heroKicker')}</span>
            <h1>
              {heroTitle.map((line, i) => (
                <span key={i}>{line}</span>
              ))}
            </h1>
            <p>{t('heroText')}</p>
            <div className="hero-actions">
              <Link to="/shop" className="btn btn-cream btn-lg">
                <span>{t('shopNow')}</span>
                <Icon name="arrowLeft" size={18} className="flip-ltr" />
              </Link>
              <a href="#collections" className="btn btn-outline-light btn-lg">
                <span>{t('exploreCats')}</span>
              </a>
            </div>
          </div>
          <div className="hero-visual">
            {hero ? (
              <Link to={`/product/${hero.slug}`} className="hero-card">
                <ProductImage images={hero.images} alt={hero.name} size="large" />
                <div className="hero-card-tag">
                  <span>{hero.name}</span>
                  <Icon name="arrowLeft" size={16} className="flip-ltr" />
                </div>
              </Link>
            ) : (
              <div className="hero-card is-empty">
                <LogoMark height={64} />
                <span className="hero-word">SAAD</span>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="perks container">
        <div className="perk">
          <Icon name="truck" size={26} />
          <div>
            <strong>{t('freeDelivery')}</strong>
            <span>{settings?.delivery_note || t('freeDeliveryText')}</span>
          </div>
        </div>
        <div className="perk">
          <Icon name="cash" size={26} />
          <div>
            <strong>{t('cod')}</strong>
            <span>{t('codText')}</span>
          </div>
        </div>
        <div className="perk">
          <Icon name="ruler" size={26} />
          <div>
            <strong>{t('sizesTitle')}</strong>
            <span>{t('sizesText')}</span>
          </div>
        </div>
      </section>

      {cats.data?.data?.length > 0 && (
        <section className="section container" id="collections">
          <div className="section-head">
            <div>
              <span className="kicker">{t('categories')}</span>
              <h2>{t('exploreCats')}</h2>
            </div>
          </div>
          <div className="cat-grid">
            {cats.data.data.map((c, i) => (
              <Link key={c.id} to={`/shop?category=${c.slug}`} className={`cat-card tone-${i % 4}`}>
                {c.image ? <img src={imageUrl(c.image)} alt={c.name} loading="lazy" /> : <LogoMark height={40} className="cat-card-mark" />}
                <div className="cat-card-body">
                  <h3>{c.name}</h3>
                  <span>
                    {c.products_count} {t('products')}
                  </span>
                </div>
                <Icon name="arrowLeft" size={20} className="cat-card-arrow flip-ltr" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <Section kicker="NEW" title={t('newArrivals')} link="/shop?sort=newest" linkLabel={t('viewAll')}>
        {latest.loading && !latest.data ? (
          <ProductGridSkeleton count={4} />
        ) : (
          <div className="product-grid">
            {latest.data?.data?.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </Section>

      {sale.data?.data?.length > 0 && (
        <section className="sale-band">
          <div className="container">
            <div className="section-head">
              <div>
                <span className="kicker kicker-light">SALE</span>
                <h2>{t('onSale')}</h2>
              </div>
              <Link to="/shop?on_sale=true" className="link-arrow is-light">
                {t('viewAll')} <Icon name="arrowLeft" size={18} className="flip-ltr" />
              </Link>
            </div>
            <div className="product-grid">
              {sale.data.data.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      <ReviewsStrip />

      <section className="brand-statement container">
        <LogoMark height={54} />
        <p>
          {lang === 'ar'
            ? 'ما منحب الزحمة. قطعة وحدة منيحة، لون هادي، وقماش بيضل معك سنين. هيك بنعمل صاد.'
            : 'No noise. One good piece, a calm color, and fabric that lasts for years. That is SAAD.'}
        </p>
      </section>
    </div>
  );
}
