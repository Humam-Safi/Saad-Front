import { useEffect } from 'react';
import { Routes } from '../lib/router.jsx';
import { useI18n } from '../lib/i18n.jsx';
import { AdminLayout } from './AdminLayout.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Products from './pages/Products.jsx';
import ProductForm from './pages/ProductForm.jsx';
import Categories from './pages/Categories.jsx';
import Orders from './pages/Orders.jsx';
import Sales, { NewSale } from './pages/Sales.jsx';
import Purchases, { NewPurchase } from './pages/Purchases.jsx';
import Reports from './pages/Reports.jsx';
import Users from './pages/Users.jsx';
import Activity from './pages/Activity.jsx';
import Settings from './pages/Settings.jsx';
import Reviews from './pages/Reviews.jsx';
import Returns from './pages/Returns.jsx';
import '../styles/admin.css';

const routes = [
  { path: '/admin', element: () => <Dashboard /> },
  { path: '/admin/products', element: () => <Products /> },
  { path: '/admin/products/new', element: () => <ProductForm key="new" /> },
  { path: '/admin/products/:id', element: ({ id }) => <ProductForm key={id} id={id} /> },
  { path: '/admin/categories', element: () => <Categories /> },
  { path: '/admin/reviews', element: () => <Reviews /> },
  { path: '/admin/returns', element: () => <Returns /> },
  { path: '/admin/orders', element: () => <Orders /> },
  { path: '/admin/sales', element: () => <Sales /> },
  { path: '/admin/sales/new', element: () => <NewSale /> },
  { path: '/admin/purchases', element: () => <Purchases /> },
  { path: '/admin/purchases/new', element: () => <NewPurchase /> },
  { path: '/admin/reports', element: () => <Reports /> },
  { path: '/admin/users', element: () => <Users /> },
  { path: '/admin/activity', element: () => <Activity /> },
  { path: '/admin/settings', element: () => <Settings /> },
];

export default function AdminApp() {
  const { lang, setLang } = useI18n();
  // The dashboard is Arabic only.
  useEffect(() => {
    if (lang !== 'ar') setLang('ar');
  }, [lang, setLang]);
  useEffect(() => {
    document.title = 'لوحة التحكم | صاد';
    return () => {
      document.title = 'صاد | SAAD';
    };
  }, []);
  return (
    <AdminLayout>
      <Routes
        routes={routes}
        fallback={
          <div className="empty">
            <h3>الصفحة مو موجودة</h3>
          </div>
        }
      />
    </AdminLayout>
  );
}
