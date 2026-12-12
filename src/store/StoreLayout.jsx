import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, navigate, useLocation } from '../lib/router.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { useAuth, useCart, useSettings } from '../lib/store.jsx';
import { Icon } from '../components/Icons.jsx';
import { LogoMark, LogoLockup } from '../components/Logo.jsx';
import { IconButton, cx } from '../components/ui.jsx';
import { CartDrawer } from './CartDrawer.jsx';

function SearchBox({ onDone }) {
  const { t } = useI18n();
  const [q, setQ] = useState(() => new URLSearchParams(window.location.search).get('search') || '');
  return (
    <form
      className="search-box"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`/shop${q.trim() ? `?search=${encodeURIComponent(q.trim())}` : ''}`);
        onDone?.();
      }}
    >
      <Icon name="search" size={18} />
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
    </form>
  );
}

function Header() {
  const { t, lang, setLang } = useI18n();
  const { user, isAdmin } = useAuth();
  const { count, setOpen } = useCart();
  const { usdEnabled, currency, setCurrency } = useSettings();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 12);
    h();
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);
  useEffect(() => {
    setMenu(false);
    setSearchOpen(false);
  }, [pathname]);
  // While the menu is open: no page scrolling behind it, and Escape closes it.
  useEffect(() => {
    if (!menu) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const onHome = pathname === '/';
  return (
    <header className={cx('site-header', scrolled && 'is-scrolled', onHome && !scrolled && 'is-transparent')}>
      <div className="container header-inner">
        <IconButton icon="menu" label="menu" className="only-mobile" onClick={() => setMenu(true)} />
        <Link to="/" className="brand" aria-label="SAAD">
          <LogoMark height={22} />
          <span className="brand-word">SAAD</span>
        </Link>
        <nav className="main-nav only-desktop">
          <Link to="/" exact activeClassName="is-active">{t('home')}</Link>
          <Link to="/shop" activeClassName="is-active">{t('shop')}</Link>
          <Link to="/shop?on_sale=true">{t('onSale')}</Link>
          <Link to="/reviews" activeClassName="is-active">{t('reviews')}</Link>
          {isAdmin && <Link to="/admin">{t('admin')}</Link>}
        </nav>
        <div className="header-tools">
          <div className="only-desktop">
            <SearchBox />
          </div>
          <IconButton icon="search" label={t('search')} className="only-mobile" onClick={() => setSearchOpen((v) => !v)} />
          {usdEnabled && (
            <button className="pill-toggle only-desktop" onClick={() => setCurrency(currency === 'SYP' ? 'USD' : 'SYP')} title={t('currency')}>
              {currency === 'SYP' ? 'ل.س' : 'USD'}
            </button>
          )}
          <button className="pill-toggle" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
            {lang === 'ar' ? 'EN' : 'ع'}
          </button>
          <IconButton icon="user" label={user ? t('account') : t('login')} onClick={() => navigate(user ? (isAdmin ? '/admin' : '/account') : '/login')} />
          {!isAdmin && <IconButton icon="bag" label={t('cart')} badge={count || null} onClick={() => setOpen(true)} />}
        </div>
      </div>
      {searchOpen && (
        <div className="container mobile-search">
          <SearchBox onDone={() => setSearchOpen(false)} />
        </div>
      )}

      {/* Rendered on <body>: the sticky header uses backdrop-filter, which would otherwise
          trap this fixed overlay inside the header's box. */}
      {createPortal(
        <div className={cx('mobile-menu', menu && 'is-open')} onClick={() => setMenu(false)} aria-hidden={!menu}>
          <div className="mobile-menu-panel" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-menu-head">
              <LogoLockup height={30} />
              <IconButton icon="close" label="close" onClick={() => setMenu(false)} />
            </div>
            <Link to="/">{t('home')}</Link>
            <Link to="/shop">{t('shop')}</Link>
            <Link to="/shop?on_sale=true">{t('onSale')}</Link>
            <Link to="/reviews">{t('reviews')}</Link>
            <Link to={user ? (isAdmin ? '/admin' : '/account') : '/login'}>{user ? t('account') : t('login')}</Link>
            {usdEnabled && (
              <button className="mobile-menu-link" onClick={() => setCurrency(currency === 'SYP' ? 'USD' : 'SYP')}>
                {t('currency')}: {currency === 'SYP' ? 'ل.س' : 'USD'}
              </button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </header>
  );
}

function Footer() {
  const { t } = useI18n();
  const { settings } = useSettings();
  const wa = settings?.whatsapp?.replace(/[^0-9]/g, '');
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <LogoLockup height={34} />
          <p>{t('footerText')}</p>
        </div>
        <div>
          <h4>{t('shop')}</h4>
          <Link to="/shop">{t('shop')}</Link>
          <Link to="/shop?sort=newest">{t('newArrivals')}</Link>
          <Link to="/shop?on_sale=true">{t('onSale')}</Link>
          <Link to="/reviews">{t('reviews')}</Link>
        </div>
        <div>
          <h4>{t('contact')}</h4>
          {settings?.store_phone && (
            <a href={`tel:${settings.store_phone}`}>
              <Icon name="phone" size={16} /> <span dir="ltr">{settings.store_phone}</span>
            </a>
          )}
          {wa && (
            <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">
              <Icon name="whatsapp" size={16} /> WhatsApp
            </a>
          )}
          <span className="footer-note">
            <Icon name="pin" size={16} /> {settings?.delivery_note}
          </span>
        </div>
        <div>
          <h4>{t('followUs')}</h4>
          <div className="socials">
            {settings?.instagram && (
              <a href={settings.instagram.startsWith('http') ? settings.instagram : `https://instagram.com/${settings.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" aria-label="Instagram">
                <Icon name="instagram" />
              </a>
            )}
            {settings?.tiktok && (
              <a href={settings.tiktok.startsWith('http') ? settings.tiktok : `https://tiktok.com/@${settings.tiktok.replace('@', '')}`} target="_blank" rel="noreferrer" aria-label="TikTok">
                <Icon name="tiktok" />
              </a>
            )}
            {wa && (
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                <Icon name="whatsapp" />
              </a>
            )}
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} SAAD · {t('rights')}</span>
        <span className="footer-word">صاد</span>
      </div>
    </footer>
  );
}

export function StoreLayout({ children }) {
  return (
    <div className="store">
      <Header />
      <main className="store-main">{children}</main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
