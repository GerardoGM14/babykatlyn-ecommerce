import { categorias, productos, slugify, type SeedProduct } from '@bk/seed';
import type { Product } from '../model/types';
import type { CatalogRepository } from './catalogRepository';

function toProduct(p: SeedProduct): Product {
  const category = categorias.find((c) => c.slug === p.category);
  return {
    slug: p.slug,
    code: p.code,
    name: p.name,
    categorySlug: p.category,
    categoryName: category?.name ?? p.category,
    subcategory: p.subcategory,
    price: p.price,
    compareAt: p.compareAt ?? undefined,
    sizes: p.sizes,
    material: p.material,
    imageUrl: p.image,
    exclusive: p.exclusive,
    isClothing: category?.isClothing ?? true,
    ageRange: category?.ageRange ?? null,
    inStock: true,
  };
}

const all = productos.map(toProduct);

/**
 * Catálogo de @bk/seed en memoria, con el mismo comportamiento que la API.
 * Solo para pruebas: la tienda lee el catálogo del backend (catalogRepository).
 */
export const seedCatalogRepository: CatalogRepository = {
  async listCategories() {
    return categorias.map((c) => ({
      slug: c.slug,
      name: c.name,
      shortName: c.shortName,
      isClothing: c.isClothing,
      ageRange: c.ageRange,
      // El filtro por edad lo resuelve la API; en este catálogo de prueba no aplica.
      ageFilters: [],
      subcategories: c.subcategories.map((name) => {
        const items = all.filter((p) => p.categorySlug === c.slug && p.subcategory === name);
        return {
          slug: slugify(name),
          name,
          imageUrl: items.find((p) => p.imageUrl)?.imageUrl ?? null,
          productCount: items.length,
        };
      }),
    }));
  },

  async listProducts({ categorySlug, subcategorySlug, page = 1, pageSize = 24, withImageFirst = false }) {
    let items = all.filter(
      (p) =>
        (!categorySlug || p.categorySlug === categorySlug) &&
        (!subcategorySlug || (p.subcategory !== null && slugify(p.subcategory) === subcategorySlug)),
    );
    if (withImageFirst) items = [...items].sort((a, b) => Number(Boolean(b.imageUrl)) - Number(Boolean(a.imageUrl)));
    const start = (page - 1) * pageSize;
    return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
  },

  async findBySlug(slug) {
    return all.find((p) => p.slug === slug) ?? null;
  },
};
