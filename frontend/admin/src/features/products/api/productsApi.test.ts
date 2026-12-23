import { afterEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, mockFetch } from '@/shared/api/testing';
import type { ProductQuery } from '../model/types';
import { productsApi, productsQueryString } from './productsApi';

const query = (q: Partial<ProductQuery> = {}): ProductQuery => ({
  page: 1,
  pageSize: 10,
  search: '',
  category: '',
  status: 'todos',
  ...q,
});

afterEach(() => vi.unstubAllGlobals());

describe('productsQueryString', () => {
  it('solo envía los filtros activos', () => {
    expect(productsQueryString(query())).toBe('pagina=1&por_pagina=10');
  });

  it('traduce la consulta a los parámetros del backend', () => {
    const qs = new URLSearchParams(
      productsQueryString(query({ page: 3, search: '  cárdigan ', category: 'accesorios', status: 'sin-foto' })),
    );
    expect(Object.fromEntries(qs)).toEqual({
      pagina: '3',
      por_pagina: '10',
      q: 'cárdigan',
      categoria: 'accesorios',
      estado: 'sin-foto',
    });
  });
});

describe('productsApi', () => {
  function calls() {
    return mockFetch(() => jsonResponse({}));
  }

  it('usa las rutas del backend para listar', async () => {
    const fetchMock = mockFetch((url) => jsonResponse(url.includes('categorias') ? [] : {}));
    await productsApi.list(query({ status: 'rebajados' }));
    await productsApi.withoutPhoto(3);
    await productsApi.categories();
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      '/api/v1/admin/productos?pagina=1&por_pagina=10&estado=rebajados',
      '/api/v1/admin/productos/sin-foto?limite=3',
      '/api/v1/admin/categorias',
    ]);
  });

  it('envía cada cambio con su método y cuerpo', async () => {
    const fetchMock = calls();
    await productsApi.setStatus('vestido-tul', 'oculto');
    await productsApi.setExclusive('vestido-tul', true);
    await productsApi.setSalePrice('vestido-tul', 39.9);
    await productsApi.setSalePrice('vestido-tul', null);
    await productsApi.remove('vestido-tul');
    await productsApi.restore('vestido-tul');

    const sent = fetchMock.mock.calls.map(([url, init]) => [init.method, url.replace('/api/v1/admin/productos/', ''), init.body]);
    expect(sent).toEqual([
      ['PATCH', 'vestido-tul', '{"status":"oculto"}'],
      ['PATCH', 'vestido-tul', '{"exclusive":true}'],
      ['PUT', 'vestido-tul/rebaja', '{"salePrice":39.9}'],
      ['PUT', 'vestido-tul/rebaja', '{"salePrice":null}'],
      ['DELETE', 'vestido-tul', undefined],
      ['POST', 'vestido-tul/restaurar', undefined],
    ]);
  });

  it('codifica el id en la URL', async () => {
    const fetchMock = calls();
    await productsApi.remove('a/b?c');
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/v1/admin/productos/a%2Fb%3Fc');
  });

  it('muestra el mensaje del backend cuando rechaza la rebaja', async () => {
    mockFetch(() =>
      jsonResponse(
        { error: { status: 422, code: 'validation_error', message: 'El precio rebajado debe ser mayor que 0 y menor que S/ 28.00.', reference: 'KTL-422-AAAA' } },
        422,
      ),
    );
    await expect(productsApi.setSalePrice('x', 30)).rejects.toThrow('menor que S/ 28.00');
  });
});
