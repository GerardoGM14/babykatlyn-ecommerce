import type { ReactNode } from 'react';
import { BoxIcon, FileSheetIcon, HomeIcon, ImageIcon, ReceiptIcon, SettingsIcon, TagIcon } from '@bk/ui';

export type NavItem = { label: string; to: string; icon: ReactNode; end?: boolean };
export type NavGroup = { label: string; items: NavItem[] };

export const navigation: NavGroup[] = [
  {
    label: 'Tienda',
    items: [
      { label: 'Resumen', to: '/', icon: <HomeIcon />, end: true },
      { label: 'Productos', to: '/productos', icon: <BoxIcon /> },
      { label: 'Categorías', to: '/categorias', icon: <TagIcon /> },
      { label: 'Banners', to: '/banners', icon: <ImageIcon /> },
    ],
  },
  {
    label: 'Ventas',
    items: [{ label: 'Pedidos', to: '/pedidos', icon: <ReceiptIcon /> }],
  },
  {
    label: 'Herramientas',
    items: [
      { label: 'Importar Excel', to: '/importar', icon: <FileSheetIcon /> },
      { label: 'Configuración', to: '/configuracion', icon: <SettingsIcon /> },
    ],
  },
];
