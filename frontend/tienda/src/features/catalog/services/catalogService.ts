import { catalogRepository as apiCatalogRepository, type CatalogRepository } from '../api/catalogRepository';
import type { Category, CategoryShortcut, Product, ProductPage } from '../model/types';

/** Casos de uso del catálogo para las páginas. */
export const createCatalogService = (catalogRepository: CatalogRepository) => ({
  /** Solo categorías con productos (Juguetes aparecerá cuando tenga). */
  async menuCategories(): Promise<Category[]> {
    const cats = await catalogRepository.listCategories();
    return cats.filter((c) => c.subcategories.some((s) => s.productCount > 0));
  },

  /** Círculos de la portada: subcategorías con foto, alternando entre categorías. */
  async homeShortcuts(limit = 12): Promise<CategoryShortcut[]> {
    const cats = await catalogRepository.listCategories();
    const pools = cats.map((c) =>
      c.subcategories
        .filter((s) => s.imageUrl && s.productCount > 0)
        .map((s) => ({ name: s.name, href: `/categoria/${c.slug}/${s.slug}`, imageUrl: s.imageUrl })),
    );
    const result: CategoryShortcut[] = [];
    const seen = new Set<string>();
    for (let round = 0; result.length < limit && pools.some((p) => p.length > round); round++) {
      for (const pool of pools) {
        const item = pool[round];
        if (item && !seen.has(item.name) && result.length < limit) {
          seen.add(item.name);
          result.push(item);
        }
      }
    }
    return result;
  },

  /** "Para ti": productos con foto, mezclando categorías. */
  async forYou(limit = 10): Promise<Product[]> {
    const cats = await catalogRepository.listCategories();
    const lists = await Promise.all(
      cats.map((c) => catalogRepository.listProducts({ categorySlug: c.slug, pageSize: limit, withImageFirst: true })),
    );
    const pools = lists.map((l) => l.items.filter((p) => p.imageUrl));
    const result: Product[] = [];
    for (let i = 0; result.length < limit && pools.some((p) => p.length > i); i++) {
      for (const pool of pools) if (pool[i] && result.length < limit) result.push(pool[i]!);
    }
    return result;
  },

  category(slug: string): Promise<Category | undefined> {
    return catalogRepository.listCategories().then((cats) => cats.find((c) => c.slug === slug));
  },

  products(categorySlug: string, subcategorySlug: string | undefined, page: number): Promise<ProductPage> {
    return catalogRepository.listProducts({ categorySlug, subcategorySlug, page, pageSize: 24, withImageFirst: true });
  },

  product(slug: string): Promise<Product | null> {
    return catalogRepository.findBySlug(slug);
  },

  /** "También te puede gustar": misma subcategoría, con foto primero. */
  async related(product: Product, limit = 5): Promise<Product[]> {
    const page = await catalogRepository.listProducts({ categorySlug: product.categorySlug, pageSize: 200, withImageFirst: true });
    const same = page.items.filter((p) => p.slug !== product.slug && p.subcategory === product.subcategory);
    const others = page.items.filter((p) => p.slug !== product.slug && p.subcategory !== product.subcategory);
    return [...same, ...others].slice(0, limit);
  },
});

export const catalogService = createCatalogService(apiCatalogRepository);
