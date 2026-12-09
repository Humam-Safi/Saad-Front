import { useI18n } from '../lib/i18n.jsx';
import { useCart, usePrice, useSettings } from '../lib/store.jsx';
import { navigate, Link } from '../lib/router.jsx';
import { Button, Drawer, Empty, IconButton, useToast, cx } from '../components/ui.jsx';
import { ProductImage } from './ProductCard.jsx';

export function CartLines({ compact = false }) {
  const { t } = useI18n();
  const { cart, update, remove, busy } = useCart();
  const { toast } = useToast();
  const price = usePrice();
  const { settings } = useSettings();
  const rate = settings?.usd_rate;
  const act = (p) => p.catch((e) => toast(e.message, 'error'));
  return (
    <ul className={cx('cart-lines', compact && 'is-compact', busy && 'is-busy')}>
      {cart.items.map((it) => (
        <li key={it.id} className={cx('cart-line', it.availability !== 'available' && 'is-problem')}>
          <Link to={`/product/${it.slug}`} className="cart-line-img">
            <ProductImage images={{ real: it.image }} alt={it.name} />
          </Link>
          <div className="cart-line-info">
            <Link to={`/product/${it.slug}`} className="cart-line-name">
              {it.name}
            </Link>
            <span className="cart-line-meta">
              {t('size')}: <strong>{it.size}</strong>
            </span>
            {it.availability === 'unavailable' && <span className="cart-line-warn">{t('unavailable')}</span>}
            {it.availability === 'insufficient_stock' && (
              <span className="cart-line-warn">
                {t('insufficient')} ({it.max_quantity})
              </span>
            )}
            <div className="cart-line-actions">
              <div className="qty">
                <button onClick={() => act(it.quantity > 1 ? update(it.id, { quantity: it.quantity - 1 }) : remove(it.id))} aria-label="-">
                  −
                </button>
                <span>{it.quantity}</span>
                <button onClick={() => act(update(it.id, { quantity: it.quantity + 1 }))} disabled={it.quantity >= it.max_quantity} aria-label="+">
                  +
                </button>
              </div>
              <IconButton icon="trash" size={17} label={t('remove')} onClick={() => act(remove(it.id))} />
            </div>
          </div>
          <div className="cart-line-price">
            <span>{price(it.line_total, rate ? Math.round((it.line_total / rate) * 100) / 100 : null)}</span>
            {it.old_price && <small className="price-old">{price(it.old_price * it.quantity, rate ? Math.round(((it.old_price * it.quantity) / rate) * 100) / 100 : null)}</small>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function CartTotals() {
  const { t } = useI18n();
  const { cart } = useCart();
  const price = usePrice();
  const { settings } = useSettings();
  const rate = settings?.usd_rate;
  const usd = (v) => (rate ? Math.round((v / rate) * 100) / 100 : null);
  return (
    <div className="cart-totals">
      {cart.savings > 0 && (
        <div className="cart-total-row is-savings">
          <span>{t('savings')}</span>
          <span>{price(cart.savings, usd(cart.savings))}</span>
        </div>
      )}
      <div className="cart-total-row is-main">
        <span>{t('subtotal')}</span>
        <span>{price(cart.subtotal, cart.subtotal_usd)}</span>
      </div>
    </div>
  );
}

export function CartDrawer() {
  const { t } = useI18n();
  const { cart, open, setOpen, count } = useCart();
  const empty = !cart?.items?.length;
  return (
    <Drawer
      open={open}
      onClose={() => setOpen(false)}
      title={`${t('cart')}${count ? ` (${count})` : ''}`}
      footer={
        !empty && (
          <>
            <CartTotals />
            {cart.has_unavailable_items && <p className="form-note is-warn">{t('fixCart')}</p>}
            <Button
              block
              size="lg"
              disabled={cart.has_unavailable_items}
              onClick={() => {
                setOpen(false);
                navigate('/checkout');
              }}
            >
              {t('checkout')}
            </Button>
          </>
        )
      }
    >
      {empty ? (
        <Empty
          icon="bag"
          title={t('cartEmpty')}
          text={t('cartEmptyText')}
          action={
            <Button
              variant="secondary"
              onClick={() => {
                setOpen(false);
                navigate('/shop');
              }}
            >
              {t('shopNow')}
            </Button>
          }
        />
      ) : (
        <CartLines />
      )}
    </Drawer>
  );
}
