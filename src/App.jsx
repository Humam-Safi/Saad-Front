import { lazy, Suspense, useEffect } from 'react';
import { RouterProvider, Routes, useLocation } from './lib/router.jsx';
import { I18nProvider } from './lib/i18n.jsx';
import { AuthProvider, CartProvider, SettingsProvider } from './lib/store.jsx';
import { Spinner, ToastProvider } from './components/ui.jsx';
import { StoreLayout } from './store/StoreLayout.jsx';
import Home from './store/pages/Home.jsx';
import Shop from './store/pages/Shop.jsx';
import Product from './store/pages/Product.jsx';
import Checkout, { CartPage, OrderSuccess } from './store/pages/Checkout.jsx';
import AuthPage from './store/pages/Auth.jsx';
import Account from './store/pages/Account.jsx';
import Reviews from './store/pages/Reviews.jsx';
import NotFound from './store/pages/NotFound.jsx';

// The dashboard is loaded only when an admin opens it, so shoppers download less.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));

const storeRoutes = [
  { path: '/', element: () => <Home /> },
  { path: '/shop', element: () => <Shop /> },
  { path: '/product/:slug', element: ({ slug }) => <Product slug={slug} /> },
  { path: '/cart', element: () => <CartPage /> },
  { path: '/checkout', element: () => <Checkout /> },
  { path: '/order/:number', element: ({ number }) => <OrderSuccess number={number} /> },
  { path: '/account', element: () => <Account /> },
  { path: '/reviews', element: () => <Reviews /> },
];

function Shell() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!pathname.startsWith('/admin')) document.documentElement.classList.remove('is-admin');
    else document.documentElement.classList.add('is-admin');
  }, [pathname]);

  if (pathname.startsWith('/admin')) {
    return (
      <Suspense fallback={<div className="page-loader"><Spinner size={30} /></div>}>
        <AdminApp />
      </Suspense>
    );
  }
  if (pathname === '/login' || pathname === '/register') return <AuthPage mode={pathname.slice(1)} />;
  return (
    <StoreLayout>
      <Routes routes={storeRoutes} fallback={<NotFound />} />
    </StoreLayout>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <I18nProvider>
        <ToastProvider>
          <SettingsProvider>
            <AuthProvider>
              <CartProvider>
                <Shell />
              </CartProvider>
            </AuthProvider>
          </SettingsProvider>
        </ToastProvider>
      </I18nProvider>
    </RouterProvider>
  );
}
