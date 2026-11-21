import { categorias, productos, slugify } from '@bk/seed';

export type NavLink = { label: string; href: string };
export type NavCategory = NavLink & { subcategories: NavLink[] };

/**
 * Menú desde las categorías de la dueña; solo se muestran las que tienen productos.
 * TODO(catálogo): leerlo de la API cuando exista el backend.
 */
export const navCategories: NavCategory[] = categorias
  .map((c) => {
    const subs = c.subcategories.filter((s) => productos.some((p) => p.category === c.slug && p.subcategory === s));
    return {
      label: c.shortName,
      href: `/categoria/${c.slug}`,
      subcategories: subs.map((s) => ({ label: s, href: `/categoria/${c.slug}/${slugify(s)}` })),
    };
  })
  .filter((c) => c.subcategories.length > 0);

export const mainNav: NavLink[] = [
  { label: 'Inicio', href: '/' },
  ...navCategories.map(({ label, href }) => ({ label, href })),
  { label: 'Cómo comprar', href: '/#como-comprar' },
];

export const legalNav: NavLink[] = [
  { label: 'Términos y condiciones', href: '/terminos' },
  { label: 'Cambios y devoluciones', href: '/cambios' },
  { label: 'Política de privacidad', href: '/privacidad' },
  { label: 'Libro de reclamaciones', href: '/libro-de-reclamaciones' },
];
