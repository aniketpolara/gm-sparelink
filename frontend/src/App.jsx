import { lazy, Suspense } from 'react';
import { PageLoader } from './components/ui';
import { Navigate, Outlet, RouterProvider, ScrollRestoration, createBrowserRouter } from 'react-router';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { RequireAuth } from './layouts/RequireAuth';
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
import CatalogueLayout from './layouts/CatalogueLayout';
const Login = lazy(() => import('./pages/admin/Login'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Categories = lazy(() => import('./pages/admin/Categories'));
const Products = lazy(() => import('./pages/admin/Products'));
const ProductForm = lazy(() => import('./pages/admin/ProductForm'));
const Preview = lazy(() => import('./pages/admin/Preview'));
const ShareCatalogue = lazy(() => import('./pages/admin/ShareCatalogue'));
const ClientLinks = lazy(() => import('./pages/admin/ClientLinks'));
const Settings = lazy(() => import('./pages/admin/Settings'));
import Home from './pages/catalogue/Home';
import CatalogueCategories from './pages/catalogue/Categories';
import CategoryProducts from './pages/catalogue/CategoryProducts';
import ProductDetail from './pages/catalogue/ProductDetail';
import Search from './pages/catalogue/Search';
import NotFound from './pages/NotFound';

// Same pages for public, client and preview catalogues; the layout picks the API.
const catalogueChildren = [
  { index: true, element: <Home /> },
  { path: 'categories', element: <CatalogueCategories /> },
  { path: 'category/:slug', element: <CategoryProducts /> },
  { path: 'product/:slug', element: <ProductDetail /> },
  { path: 'search', element: <Search /> },
  { path: '*', element: <NotFound embedded /> },
];

const Root = () => (
  <>
    <ScrollRestoration />
    <Suspense fallback={<PageLoader />}>
      <Outlet />
    </Suspense>
  </>
);

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/', element: <Navigate to="/catalogue" replace /> },
      { path: '/catalogue', element: <CatalogueLayout type="public" />, children: catalogueChildren },
      { path: '/catalogue/client/:token', element: <CatalogueLayout type="client" />, children: catalogueChildren },
      { path: '/preview/:mode', element: <RequireAuth><CatalogueLayout type="preview" /></RequireAuth>, children: catalogueChildren },
      { path: '/admin/login', element: <Login /> },
      {
        path: '/admin',
        element: <RequireAuth><AdminLayout /></RequireAuth>,
        children: [
          { index: true, element: <Dashboard /> },
          { path: 'categories', element: <Categories /> },
          { path: 'products', element: <Products /> },
          { path: 'products/new', element: <ProductForm /> },
          { path: 'products/:id/edit', element: <ProductForm key="edit" /> },
          { path: 'preview', element: <Preview /> },
          { path: 'share', element: <RequireAuth adminOnly><ShareCatalogue /></RequireAuth> },
          { path: 'client-links', element: <RequireAuth adminOnly><ClientLinks /></RequireAuth> },
          { path: 'settings', element: <RequireAuth adminOnly><Settings /></RequireAuth> },
          { path: '*', element: <NotFound embedded /> },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>
  );
}
