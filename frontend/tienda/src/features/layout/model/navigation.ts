import type { Category } from '@/features/catalog/model/types';

export type NavLink = { label: string; href: string };
export type NavCategory = NavLink & { subcategories: NavLink[] };

/**
 * Menú desde las categorías del catálogo (API). Se muestran todas (también las que aún no tienen productos,
 * como Juguetes); dentro de cada una, las subcategorías con productos, o todas si la categoría está vacía.
 */
export function buildNavCategories(categories: Category[]): NavCategory[] {
  return categories.map((c) => {
    const withProducts = c.subcategories.filter((s) => s.productCount > 0);
    const subs = withProducts.length > 0 ? withProducts : c.subcategories;
    return {
      label: c.shortName,
      href: `/categoria/${c.slug}`,
      subcategories: subs.map((s) => ({ label: s.name, href: `/categoria/${c.slug}/${s.slug}` })),
    };
  });
}

export function buildMainNav(navCategories: NavCategory[]): NavLink[] {
  return [
    { label: 'Inicio', href: '/' },
    ...navCategories.map(({ label, href }) => ({ label, href })),
    { label: 'Cómo comprar', href: '/#como-comprar' },
  ];
}

export const legalNav: NavLink[] = [
  { label: 'Términos y condiciones', href: '/terminos' },
  { label: 'Cambios y devoluciones', href: '/cambios' },
  { label: 'Política de privacidad', href: '/privacidad' },
  { label: 'Libro de reclamaciones', href: '/libro-de-reclamaciones' },
];
