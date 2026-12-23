import { describe, expect, it, vi } from 'vitest';
import { CatalogApiError, createApiCatalogRepository } from './catalogRepository';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const product = {
  slug: 'vel003',
  code: 'VEL003',
  name: 'Vestido',
  categorySlug: 'bebe-0-3',
  categoryName: 'Prendas de bebé 0–3 años',
  subcategory: 'Vestidos de tul',
  price: 59,
  compareAt: null,
  sizes: ['1 año'],
  material: null,
  imageUrl: '/catalogo/vel003.webp',
  exclusive: false,
  isClothing: true,
  ageRange: '0-3 años',
  inStock: true,
};

function setup(handler: (url: string) => Response | Promise<Response>) {
  const fetchFn = vi.fn((url: string | URL | Request) => Promise.resolve(handler(String(url))));
  const repo = createApiCatalogRepository(() => 'http://api/v1', fetchFn as unknown as typeof fetch);
  return { repo, fetchFn };
}

describe('catalogRepository (API)', () => {
  it('traduce el filtro a los parámetros del backend', async () => {
    const { repo, fetchFn } = setup(() => json({ items: [], total: 0, page: 2, pageSize: 12 }));
    await repo.listProducts({ categorySlug: 'accesorios', subcategorySlug: 'medias', page: 2, pageSize: 12, withImageFirst: true, ageSlug: '6-9-meses' });
    await repo.listProducts({});
    expect(fetchFn.mock.calls.map(([url]) => String(url))).toEqual([
      'http://api/v1/catalogo/productos?pagina=2&por_pagina=12&categoria=accesorios&subcategoria=medias&foto_primero=true&edad=6-9-meses',
      'http://api/v1/catalogo/productos?pagina=1&por_pagina=24',
    ]);
  });

  it('un producto sin rebaja no trae compareAt; uno rebajado sí', async () => {
    const { repo } = setup(() => json({ items: [product, { ...product, slug: 'b', compareAt: 70 }], total: 2, page: 1, pageSize: 24 }));
    const { items } = await repo.listProducts({});
    expect('compareAt' in items[0]!).toBe(false);
    expect(items[1]!.compareAt).toBe(70);
  });

  it('findBySlug devuelve null si el producto no existe o está oculto', async () => {
    const { repo, fetchFn } = setup((url) => (url.endsWith('/vel003') ? json(product) : json({ error: {} }, 404)));
    expect((await repo.findBySlug('vel003'))?.code).toBe('VEL003');
    expect(await repo.findBySlug('a b')).toBeNull();
    expect(String(fetchFn.mock.calls[1]![0])).toBe('http://api/v1/catalogo/productos/a%20b');
  });

  it('guarda las categorías unos segundos para no pedirlas en cada componente', async () => {
    const { repo, fetchFn } = setup(() => json([]));
    await Promise.all([repo.listCategories(), repo.listCategories()]);
    await repo.listCategories();
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('un error de la API no se queda en la caché', async () => {
    let calls = 0;
    const { repo } = setup(() => (++calls === 1 ? json({}, 500) : json([])));
    await expect(repo.listCategories()).rejects.toMatchObject({ status: 500 });
    await expect(repo.listCategories()).resolves.toEqual([]);
  });

  it('mantenimiento o API caída se reportan como 503', async () => {
    const down = createApiCatalogRepository(() => 'http://api/v1', (() => Promise.reject(new TypeError('ECONNREFUSED'))) as typeof fetch);
    await expect(down.findBySlug('x')).rejects.toBeInstanceOf(CatalogApiError);
    await expect(down.findBySlug('x')).rejects.toMatchObject({ status: 503 });

    const { repo } = setup(() => json({}, 503));
    await expect(repo.listProducts({})).rejects.toMatchObject({ status: 503 });
  });
});
