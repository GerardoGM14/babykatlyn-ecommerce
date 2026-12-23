import { categorias, productos, slugify, type SeedProduct } from '@bk/seed';
import type { Category, Product, ProductPage } from '../model/types';

export type ProductFilter = {
  categorySlug?: string;
  subcategorySlug?: string;
  page?: number;
  pageSize?: number;
  /** Primero los que tienen foto (para la portada). */
  withImageFirst?: boolean;
};

/** Acceso a datos del catálogo. Los componentes nunca leen los datos directamente. */
export interface CatalogRepository {
  listCategories(): Promise<Category[]>;
  listProducts(filter: ProductFilter): Promise<ProductPage>;
  findBySlug(slug: string): Promise<Product | null>;
}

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
 * Catálogo inicial importado de Canva (@bk/seed).
 * TODO(catálogo): reemplazar por la API (GET {API_URL}/catalogo/...) cuando exista el backend.
 */
const seedCatalogRepository: CatalogRepository = {
  async listCategories() {
    await devLatency();
    return categorias.map((c) => ({
      slug: c.slug,
      name: c.name,
      shortName: c.shortName,
      isClothing: c.isClothing,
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
    await devLatency();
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
    await devLatency(300);
    return all.find((p) => p.slug === slug) ?? null;
  },
};

/** En desarrollo simula la latencia de la API para ver los skeletons. En producción no espera. */
function devLatency(ms = 600): Promise<void> {
  const simulate = import.meta.env.DEV && import.meta.env.MODE !== 'test';
  return simulate ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve();
}

export const catalogRepository: CatalogRepository = seedCatalogRepository;
