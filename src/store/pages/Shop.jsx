import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useSettings } from '../../lib/store.jsx';
import { useI18n } from '../../lib/i18n.jsx';
import { useQuery } from '../../lib/router.jsx';
import { SIZES } from '../../lib/format.js';
import { Button, Checkbox, Drawer, Empty, ErrorState, Pagination, Select, useAsync, cx } from '../../components/ui.jsx';
import { ProductCard, ProductGridSkeleton } from '../ProductCard.jsx';

const SORTS = ['newest', 'price_asc', 'price_desc', 'discount', 'best_selling', 'oldest'];

function Filters({ query, setQuery, cats, facets, t }) {
  const selectedSizes = query.sizes ? query.sizes.split(',') : [];
  const { currency, settings } = useSettings();
  const rate = currency === 'USD' ? Number(settings?.usd_rate) || 0 : 0;
  // Prices in the URL/API are SYP; the boxes show the shopper's currency.
  const show = (v) => (v === undefined || v === null || v === '' ? '' : rate ? String(Math.round((Number(v) / rate) * 100) / 100) : String(v));
  const back = (v) => (v === '' ? undefined : rate ? Math.round(Number(v) * rate) : Number(v));
  const [min, setMin] = useState(show(query.min_price));
  const [max, setMax] = useState(show(query.max_price));
  useEffect(() => {
    setMin(show(query.min_price));
    setMax(show(query.max_price));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.min_price, query.max_price, rate]);
  const unit = rate ? '$' : 'ل.س';

  const toggleSize = (s) => {
    const next = selectedSizes.includes(s) ? selectedSizes.filter((x) => x !== s) : [...selectedSizes, s];
    setQuery({ sizes: next.join(','), page: undefined });
  };
  return (
    <div className="filters">
      <div className="filter-group">
        <h4>{t('categories')}</h4>
        <div className="filter-cats">
          <button className={cx('filter-cat', !query.category && 'is-active')} onClick={() => setQuery({ category: undefined, page: undefined })}>
            {t('all')}
          </button>
          {cats?.map((c) => (
            <button key={c.id} className={cx('filter-cat', query.category === c.slug && 'is-active')} onClick={() => setQuery({ category: c.slug, page: undefined })}>
              <span>{c.name}</span>
              <em>{c.products_count}</em>
            </button>
          ))}
        </div>
      </div>
      <div className="filter-group">
        <h4>{t('size')}</h4>
        <div className="size-chips">
          {SIZES.map((s) => {
            const n = facets?.sizes?.find((x) => x.size === s)?.products ?? 0;
            return (
              <button key={s} className={cx('size-chip', selectedSizes.includes(s) && 'is-active', !n && 'is-dim')} onClick={() => toggleSize(s)}>
                {s}
              </button>
            );
          })}
        </div>
      </div>
      <div className="filter-group">
        <h4>{t('price')}</h4>
        <form
          className="price-range"
          onSubmit={(e) => {
            e.preventDefault();
            setQuery({ min_price: back(min), max_price: back(max), page: undefined });
          }}
        >
          <input className="input" inputMode="decimal" placeholder={`${t('from')} ${show(facets?.price?.min)} ${unit}`} value={min} onChange={(e) => setMin(e.target.value.replace(/[^0-9.]/g, ''))} />
          <span>—</span>
          <input className="input" inputMode="decimal" placeholder={`${t('to')} ${show(facets?.price?.max)} ${unit}`} value={max} onChange={(e) => setMax(e.target.value.replace(/[^0-9.]/g, ''))} />
          <Button size="sm" variant="secondary" type="submit" icon="check" aria-label="apply" />
        </form>
      </div>
      <div className="filter-group">
        <Checkbox checked={query.in_stock === 'true'} onChange={(v) => setQuery({ in_stock: v || undefined, page: undefined })} label={t('inStock')} />
        <Checkbox checked={query.on_sale === 'true'} onChange={(v) => setQuery({ on_sale: v || undefined, page: undefined })} label={`${t('onSaleOnly')}${facets?.on_sale_count ? ` (${facets.on_sale_count})` : ''}`} />
      </div>
    </div>
  );
}

export default function Shop() {
  const { t, lang } = useI18n();
  const [query, setQuery] = useQuery();
  const [drawer, setDrawer] = useState(false);
  const page = Number(query.page || 1);

  const cats = useAsync(() => api.get('/categories', { lang }), [lang]);
  const facets = useAsync(() => api.get('/products/filters', { category: query.category, search: query.search }), [query.category, query.search]);
  const list = useAsync(
    () =>
      api.get('/products', {
        page,
        limit: 12,
        lang,
        search: query.search,
        category: query.category,
        sizes: query.sizes,
        min_price: query.min_price,
        max_price: query.max_price,
        in_stock: query.in_stock,
        on_sale: query.on_sale,
        sort: query.sort || 'newest',
      }),
    [lang, page, query.search, query.category, query.sizes, query.min_price, query.max_price, query.in_stock, query.on_sale, query.sort],
  );

  const activeCat = cats.data?.data?.find((c) => c.slug === query.category);
  const activeCount = ['sizes', 'min_price', 'max_price', 'in_stock', 'on_sale', 'category'].filter((k) => query[k]).length;
  const title = query.search ? `“${query.search}”` : query.on_sale ? t('onSale') : activeCat?.name || t('shop');
  const clearAll = () => setQuery({ sizes: undefined, min_price: undefined, max_price: undefined, in_stock: undefined, on_sale: undefined, category: undefined, search: undefined, page: undefined });

  const filters = <Filters query={query} setQuery={setQuery} cats={cats.data?.data} facets={facets.data} t={t} />;

  return (
    <div className="shop container">
      <header className="page-head">
        <span className="kicker">{t('shop')}</span>
        <h1>{title}</h1>
        {list.data && (
          <p className="muted">
            {list.data.meta.total} {t('results')}
          </p>
        )}
      </header>

      <div className="shop-layout">
        <aside className="shop-sidebar only-desktop">
          <div className="shop-sidebar-head">
            <h3>{t('filters')}</h3>
            {activeCount > 0 && (
              <button className="text-btn" onClick={clearAll}>
                {t('clear')}
              </button>
            )}
          </div>
          {filters}
        </aside>

        <div className="shop-main">
          <div className="shop-toolbar">
            <Button variant="secondary" icon="filter" className="only-mobile" onClick={() => setDrawer(true)}>
              {t('filters')}
              {activeCount > 0 && <span className="count-dot">{activeCount}</span>}
            </Button>
            <div className="shop-sort">
              <span className="muted only-desktop">{t('sort')}</span>
              <Select value={query.sort || 'newest'} onChange={(e) => setQuery({ sort: e.target.value, page: undefined })}>
                {SORTS.map((s) => (
                  <option key={s} value={s}>
                    {t(`sort_${s}`)}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {list.error ? (
            <ErrorState error={list.error} onRetry={list.reload} retryLabel={t('retry')} />
          ) : list.loading && !list.data ? (
            <ProductGridSkeleton count={9} />
          ) : list.data.data.length === 0 ? (
            <Empty icon="search" title={t('noResults')} text={t('noResultsText')} action={activeCount > 0 || query.search ? <Button variant="secondary" onClick={clearAll}>{t('clear')}</Button> : null} />
          ) : (
            <>
              <div className={cx('product-grid cols-3', list.loading && 'is-loading')}>
                {list.data.data.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
              <Pagination
                meta={list.data.meta}
                onChange={(p) => {
                  setQuery({ page: p > 1 ? p : undefined }, { replace: false });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </>
          )}
        </div>
      </div>

      <Drawer
        open={drawer}
        onClose={() => setDrawer(false)}
        title={t('filters')}
        side="start"
        width={360}
        footer={
          <div className="drawer-actions">
            <Button variant="ghost" onClick={clearAll}>
              {t('clear')}
            </Button>
            <Button block onClick={() => setDrawer(false)}>
              {t('showResults')} {list.data ? `(${list.data.meta.total})` : ''}
            </Button>
          </div>
        }
      >
        {filters}
      </Drawer>
    </div>
  );
}
