import { config } from '@/shared/config';
import type { Category, Product, ProductPage } from '../model/types';

export type ProductFilter = {
  categorySlug?: string;
  subcategorySlug?: string;
  page?: number;
  pageSize?: number;
  /** Primero los que tienen foto (para la portada). */
  withImageFirst?: boolean;
  /** Slug de un filtro de edad de la categoría ("6-9-meses"). */
  ageSlug?: string;
};

/** Acceso a datos del catálogo. Los componentes nunca leen los datos directamente. */
export interface CatalogRepository {
  listCategories(): Promise<Category[]>;
  listProducts(filter: ProductFilter): Promise<ProductPage>;
  findBySlug(slug: string): Promise<Product | null>;
}

/** La API no respondió bien. Con status 503 (mantenimiento) la tienda muestra /mantenimiento. */
export class CatalogApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'CatalogApiError';
    this.status = status;
  }
}

/** La API manda null cuando no hay rebaja; en la tienda es "sin compareAt". */
type ApiProduct = Omit<Product, 'compareAt'> & { compareAt: number | null };
type ApiProductPage = Omit<ProductPage, 'items'> & { items: ApiProduct[] };

function toProduct({ compareAt, ...rest }: ApiProduct): Product {
  return compareAt === null ? rest : { ...rest, compareAt };
}

/** Las categorías se piden varias veces por página (menú, portada…): se guardan unos segundos. */
const CATEGORIES_TTL_MS = 5_000;

export function createApiCatalogRepository(
  baseUrl: () => string = () => config.apiUrl,
  fetchFn: typeof fetch = (...args) => fetch(...args),
): CatalogRepository {
  let categoriesCache: { at: number; value: Promise<Category[]> } | null = null;

  async function get<T>(path: string): Promise<T> {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl()}${path}`, { headers: { Accept: 'application/json' } });
    } catch {
      throw new CatalogApiError(503, 'No pudimos conectar con la API del catálogo.');
    }
    if (!response.ok) throw new CatalogApiError(response.status, `La API respondió ${response.status} en ${path}`);
    return (await response.json()) as T;
  }

  return {
    listCategories() {
      const now = Date.now();
      if (!categoriesCache || now - categoriesCache.at > CATEGORIES_TTL_MS) {
        const value = get<Category[]>('/catalogo/categorias');
        categoriesCache = { at: now, value };
        value.catch(() => (categoriesCache = null)); // un error no se queda guardado
      }
      return categoriesCache.value;
    },

    async listProducts({ categorySlug, subcategorySlug, page = 1, pageSize = 24, withImageFirst = false, ageSlug }) {
      const params = new URLSearchParams({ pagina: String(page), por_pagina: String(pageSize) });
      if (categorySlug) params.set('categoria', categorySlug);
      if (subcategorySlug) params.set('subcategoria', subcategorySlug);
      if (withImageFirst) params.set('foto_primero', 'true');
      if (ageSlug) params.set('edad', ageSlug);
      const result = await get<ApiProductPage>(`/catalogo/productos?${params}`);
      return { ...result, items: result.items.map(toProduct) };
    },

    async findBySlug(slug) {
      try {
        return toProduct(await get<ApiProduct>(`/catalogo/productos/${encodeURIComponent(slug)}`));
      } catch (e) {
        if (e instanceof CatalogApiError && e.status === 404) return null;
        throw e;
      }
    },
  };
}

/** Catálogo del backend: refleja al momento lo que la dueña cambia en el admin. */
export const catalogRepository: CatalogRepository = createApiCatalogRepository();
