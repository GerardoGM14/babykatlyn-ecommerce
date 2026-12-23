import { Outlet, createBrowserRouter } from 'react-router-dom';
import { RequireAuth } from '@/features/auth/components/RequireAuth';
import { SessionProvider } from '@/features/auth/hooks/SessionProvider';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { NotFoundPage } from '@/features/errors/pages/NotFoundPage';
import { RouteErrorPage } from '@/features/errors/pages/RouteErrorPage';
import { BannersPage } from '@/features/banners/pages/BannersPage';
import { CategoriesPage } from '@/features/categories/pages/CategoriesPage';
import { ImportPage } from '@/features/import/pages/ImportPage';
import { OrderDetailPage } from '@/features/orders/pages/OrderDetailPage';
import { OrdersPage } from '@/features/orders/pages/OrdersPage';
import { ProductFormPage } from '@/features/products/pages/ProductFormPage';
import { ProductsPage } from '@/features/products/pages/ProductsPage';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import type { RouteHandle } from '@/shared/ui/Breadcrumbs';
import { ToastProvider } from '@/shared/ui/toast/ToastProvider';
import { AdminLayout } from './layout/AdminLayout';

const crumb = (label: string): RouteHandle => ({ crumb: label });

function Providers() {
  return (
    <ToastProvider>
      <SessionProvider>
        <Outlet />
      </SessionProvider>
    </ToastProvider>
  );
}

export const router = createBrowserRouter(
  [
    {
      element: <Providers />,
      errorElement: <RouteErrorPage />,
      children: [
        { path: '/login', element: <LoginPage /> },
        {
          path: '/',
          element: (
            <RequireAuth>
              <AdminLayout />
            </RequireAuth>
          ),
          handle: crumb('Inicio'),
          children: [
            { index: true, element: <DashboardPage />, handle: crumb('Resumen') },
            {
              path: 'productos',
              handle: crumb('Productos'),
              children: [
                { index: true, element: <ProductsPage /> },
                { path: 'nuevo', handle: crumb('Nuevo producto'), element: <ProductFormPage /> },
                { path: ':id', handle: crumb('Editar producto'), element: <ProductFormPage /> },
              ],
            },
            { path: 'categorias', handle: crumb('Categorías'), element: <CategoriesPage /> },
            { path: 'banners', handle: crumb('Banners'), element: <BannersPage /> },
            {
              path: 'pedidos',
              handle: crumb('Pedidos'),
              children: [
                { index: true, element: <OrdersPage /> },
                { path: ':code', handle: crumb('Detalle'), element: <OrderDetailPage /> },
              ],
            },
            { path: 'importar', handle: crumb('Importar Excel'), element: <ImportPage /> },
            { path: 'configuracion', handle: crumb('Configuración'), element: <SettingsPage /> },
            { path: '*', element: <NotFoundPage />, handle: crumb('No encontrada') },
          ],
        },
      ],
    },
  ],
  { basename: '/admin' },
);
