import { http } from '@/shared/api/httpClient';
import { categoriesApi } from '@/features/categories/api/categoriesApi';
import type { AdminProduct, CategoryOption, Page, ProductInput, ProductQuery, ProductStatus } from '../model/types';

/** Catálogo en el backend (/api/v1/admin/productos). Todas las rutas exigen sesión. */
export function productsQueryString(q: ProductQuery): string {
  const params = new URLSearchParams({ pagina: String(q.page), por_pagina: String(q.pageSize) });
  const search = q.search.trim();
  if (search) params.set('q', search);
  if (q.category) params.set('categoria', q.category);
  if (q.status !== 'todos') params.set('estado', q.status);
  return params.toString();
}

const productPath = (id: string) => `/admin/productos/${encodeURIComponent(id)}`;

export const productsApi = {
  list(q: ProductQuery): Promise<Page<AdminProduct>> {
    return http.get(`/admin/productos?${productsQueryString(q)}`);
  },

  /** Productos sin foto (para completar desde el admin). */
  withoutPhoto(limit = 5): Promise<Page<AdminProduct>> {
    return http.get(`/admin/productos/sin-foto?limite=${limit}`);
  },

  async categories(): Promise<CategoryOption[]> {
    return (await categoriesApi.list()).map((c) => ({ slug: c.slug, name: c.shortName }));
  },

  get(id: string): Promise<AdminProduct> {
    return http.get(productPath(id));
  },

  create(body: ProductInput): Promise<AdminProduct> {
    return http.post('/admin/productos', body);
  },

  update(id: string, body: ProductInput): Promise<AdminProduct> {
    return http.put(productPath(id), body);
  },

  setStatus(id: string, status: ProductStatus): Promise<AdminProduct> {
    return http.patch(productPath(id), { status });
  },

  setExclusive(id: string, exclusive: boolean): Promise<AdminProduct> {
    return http.patch(productPath(id), { exclusive });
  },

  /**
   * Rebaja el precio: el precio actual (o el original, si ya estaba rebajado) pasa a mostrarse tachado.
   * Con null quita la rebaja y vuelve al precio original.
   */
  setSalePrice(id: string, salePrice: number | null): Promise<AdminProduct> {
    return http.put(`${productPath(id)}/rebaja`, { salePrice });
  },

  /** Lo quita del admin y de la tienda; se puede deshacer con `restore`. */
  remove(id: string): Promise<AdminProduct> {
    return http.delete(productPath(id));
  },

  /** Deshace la eliminación: vuelve a su lugar en el catálogo. */
  restore(id: string): Promise<AdminProduct> {
    return http.post(`${productPath(id)}/restaurar`);
  },
};
