import { Outlet, createBrowserRouter } from 'react-router-dom';
import { FileSheetIcon, ImageIcon, PlusIcon, ReceiptIcon, SettingsIcon, TagIcon } from '@bk/ui';
import { RequireAuth } from '@/features/auth/components/RequireAuth';
import { SessionProvider } from '@/features/auth/hooks/SessionProvider';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { NotFoundPage } from '@/features/errors/pages/NotFoundPage';
import { RouteErrorPage } from '@/features/errors/pages/RouteErrorPage';
import { ProductsPage } from '@/features/products/pages/ProductsPage';
import { ComingSoonPage } from '@/shared/pages/ComingSoonPage';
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
                {
                  path: 'nuevo',
                  handle: crumb('Nuevo producto'),
                  element: (
                    <ComingSoonPage
                      title="Nuevo producto"
                      description="Nombre, categoría, fotos, tallas, colores y precios."
                      icon={<PlusIcon size={26} />}
                    />
                  ),
                },
              ],
            },
            {
              path: 'categorias',
              handle: crumb('Categorías'),
              element: <ComingSoonPage title="Categorías" description="Orden y fotos de las categorías." icon={<TagIcon size={26} />} />,
            },
            {
              path: 'banners',
              handle: crumb('Banners'),
              element: (
                <ComingSoonPage title="Banners" description="Las imágenes del carrusel del inicio." icon={<ImageIcon size={26} />} />
              ),
            },
            {
              path: 'pedidos',
              handle: crumb('Pedidos'),
              element: (
                <ComingSoonPage
                  title="Pedidos"
                  description="Pedidos con voucher de pago por revisar, y los que llegan por WhatsApp."
                  icon={<ReceiptIcon size={26} />}
                />
              ),
            },
            {
              path: 'importar',
              handle: crumb('Importar Excel'),
              element: (
                <ComingSoonPage
                  title="Importar Excel"
                  description="Descarga la plantilla, llénala y súbela para crear o actualizar productos."
                  icon={<FileSheetIcon size={26} />}
                />
              ),
            },
            {
              path: 'configuracion',
              handle: crumb('Configuración'),
              element: (
                <ComingSoonPage
                  title="Configuración"
                  description="Datos de la tienda, WhatsApp y usuarios del panel."
                  icon={<SettingsIcon size={26} />}
                />
              ),
            },
            { path: '*', element: <NotFoundPage />, handle: crumb('No encontrada') },
          ],
        },
      ],
    },
  ],
  { basename: '/admin' },
);
