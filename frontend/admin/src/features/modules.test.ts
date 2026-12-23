import { afterEach, describe, expect, it, vi } from 'vitest';
import { download } from '@/shared/api/httpClient';
import { mediaApi } from '@/shared/api/mediaApi';
import { jsonResponse, mockFetch } from '@/shared/api/testing';
import { parseMoney } from '@/shared/ui/form';
import { bannersApi } from './banners/api/bannersApi';
import { validateBanner } from './banners/components/BannerDialog';
import { categoriesApi } from './categories/api/categoriesApi';
import { importApi } from './import/api/importApi';
import { ordersApi, ordersQueryString } from './orders/api/ordersApi';
import { NEXT_STATUS, customerWhatsapp, orderDate } from './orders/model/status';
import { productsApi } from './products/api/productsApi';
import { validateProduct } from './products/pages/ProductFormPage';
import { settingsApi } from './settings/api/settingsApi';

afterEach(() => vi.unstubAllGlobals());

function calls() {
  return mockFetch(() => jsonResponse([]));
}

const sent = (fetchMock: ReturnType<typeof calls>) =>
  fetchMock.mock.calls.map(([url, init]) => [init.method ?? 'GET', url.replace('/api/v1', ''), typeof init.body === 'string' ? init.body : init.body ? 'form' : undefined]);

describe('clientes de la API del admin', () => {
  it('productos: crear, editar y leer', async () => {
    const fetchMock = calls();
    const body = { name: 'X' } as never;
    await productsApi.get('a b');
    await productsApi.create(body);
    await productsApi.update('vel003', body);
    expect(sent(fetchMock)).toEqual([
      ['GET', '/admin/productos/a%20b', undefined],
      ['POST', '/admin/productos', '{"name":"X"}'],
      ['PUT', '/admin/productos/vel003', '{"name":"X"}'],
    ]);
  });

  it('productos: las categorías del filtro usan el nombre corto', async () => {
    mockFetch(() => jsonResponse([{ slug: 'bebe-0-3', name: 'Prendas de bebé', shortName: 'Bebé 0–3' }]));
    expect(await productsApi.categories()).toEqual([{ slug: 'bebe-0-3', name: 'Bebé 0–3' }]);
  });

  it('categorías y banners', async () => {
    const fetchMock = calls();
    const body = { name: 'X' } as never;
    await categoriesApi.list();
    await categoriesApi.create(body);
    await categoriesApi.update('ninos', body);
    await categoriesApi.reorder(['b', 'a']);
    await categoriesApi.remove('ninos');
    await bannersApi.list();
    await bannersApi.create(body);
    await bannersApi.update(3, body);
    await bannersApi.reorder([3, 1]);
    await bannersApi.remove(3);
    expect(sent(fetchMock)).toEqual([
      ['GET', '/admin/categorias', undefined],
      ['POST', '/admin/categorias', '{"name":"X"}'],
      ['PUT', '/admin/categorias/ninos', '{"name":"X"}'],
      ['PUT', '/admin/categorias/orden', '{"ids":["b","a"]}'],
      ['DELETE', '/admin/categorias/ninos', undefined],
      ['GET', '/admin/banners', undefined],
      ['POST', '/admin/banners', '{"name":"X"}'],
      ['PUT', '/admin/banners/3', '{"name":"X"}'],
      ['PUT', '/admin/banners/orden', '{"ids":["3","1"]}'],
      ['DELETE', '/admin/banners/3', undefined],
    ]);
  });

  it('pedidos y configuración', async () => {
    const fetchMock = calls();
    await ordersApi.list({ status: 'nuevo', search: ' ana ', page: 2, pageSize: 15 });
    await ordersApi.get('BK-ABC');
    await ordersApi.update('BK-ABC', { status: 'pagado' });
    await settingsApi.get();
    await settingsApi.update({ whatsappNumber: '51' } as never);
    await settingsApi.changePassword('a', 'b');
    expect(sent(fetchMock)).toEqual([
      ['GET', '/admin/pedidos?pagina=2&por_pagina=15&estado=nuevo&q=ana', undefined],
      ['GET', '/admin/pedidos/BK-ABC', undefined],
      ['PATCH', '/admin/pedidos/BK-ABC', '{"status":"pagado"}'],
      ['GET', '/admin/configuracion', undefined],
      ['PUT', '/admin/configuracion', '{"whatsappNumber":"51"}'],
      ['PUT', '/auth/password', '{"currentPassword":"a","newPassword":"b"}'],
    ]);
    expect(ordersQueryString({ status: '', search: '', page: 1, pageSize: 20 })).toBe('pagina=1&por_pagina=20');
    expect(ordersApi.voucherUrl('BK-ABC')).toBe('/api/v1/admin/pedidos/BK-ABC/voucher');
  });

  it('subir una foto manda multipart sin Content-Type propio', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ url: '/api/v1/media/productos/x.webp' }, 201));
    const url = await mediaApi.upload(new File(['x'], 'foto.png', { type: 'image/png' }), 'productos');
    expect(url).toBe('/api/v1/media/productos/x.webp');
    const [path, init] = fetchMock.mock.calls[0]!;
    expect(path).toBe('/api/v1/admin/media?carpeta=productos');
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.headers).toBeUndefined();
  });

  it('importar: vista previa y aplicar', async () => {
    const fetchMock = mockFetch(() => jsonResponse({ applied: false, created: 1, updated: 0, errors: 0, rows: [] }));
    const file = new File(['x'], 'productos.xlsx');
    await importApi.run(file, false);
    await importApi.run(file, true);
    expect(sent(fetchMock)).toEqual([
      ['POST', '/admin/importar?aplicar=false', 'form'],
      ['POST', '/admin/importar?aplicar=true', 'form'],
    ]);
  });

  it('descargas: usa el nombre de archivo del servidor', async () => {
    mockFetch(() => new Response('xlsx', { headers: { 'Content-Disposition': 'attachment; filename="plantilla.xlsx"' } }));
    const file = await importApi.template();
    expect(file.filename).toBe('plantilla.xlsx');
    expect(await file.blob.text()).toBe('xlsx');

    mockFetch(() => new Response('x'));
    expect((await importApi.export()).filename).toBe('archivo');
    expect((await download('/x')).filename).toBe('archivo');
  });
});

describe('pedidos: ayudas', () => {
  it('enlace de WhatsApp a la clienta (agrega 51 a celulares de 9 dígitos)', () => {
    expect(customerWhatsapp('987 654 321', 'Hola')).toBe('https://wa.me/51987654321?text=Hola');
    expect(customerWhatsapp('51987654321', 'a b')).toBe('https://wa.me/51987654321?text=a%20b');
  });

  it('el siguiente estado sigue el flujo del pedido', () => {
    expect(NEXT_STATUS.nuevo?.status).toBe('pagado');
    expect(NEXT_STATUS.enviado?.status).toBe('entregado');
    expect(NEXT_STATUS.entregado).toBeUndefined();
  });

  it('fecha corta en español', () => {
    expect(orderDate('2026-12-23T15:30:00Z')).toMatch(/dic/);
  });
});

describe('formularios', () => {
  it('parseMoney acepta coma o punto y descarta texto', () => {
    expect(parseMoney('59,90')).toBe(59.9);
    expect(parseMoney('S/ 12.5')).toBe(12.5);
    expect(parseMoney('')).toBeNull();
    expect(parseMoney('abc')).toBe(0);
  });

  const form = {
    name: 'Vestido',
    code: '',
    categorySlug: 'bebe-0-3',
    subcategory: '',
    price: '59.90',
    compareAt: '',
    sizes: [],
    material: '',
    imageUrl: null,
    exclusive: false,
    visible: true,
  };

  it('valida el producto antes de enviarlo', () => {
    expect(validateProduct(form)).toEqual({});
    expect(validateProduct({ ...form, name: ' ', categorySlug: '', price: '0' })).toEqual({
      name: expect.any(String),
      categorySlug: expect.any(String),
      price: expect.any(String),
    });
    expect(validateProduct({ ...form, compareAt: '50' }).compareAt).toBeDefined();
    expect(validateProduct({ ...form, compareAt: '79.90' }).compareAt).toBeUndefined();
  });

  it('valida el banner antes de enviarlo', () => {
    const banner = {
      tag: 'Nuevo',
      title: 'Título',
      text: '',
      ctaLabel: 'Ver',
      ctaHref: '/categoria/ninos',
      imageUrl: '/demo/a.jpg',
      imageAlt: '',
      imagePosition: 'center',
      active: true,
    };
    expect(validateBanner(banner)).toBeNull();
    expect(validateBanner({ ...banner, imageUrl: '' })).toMatch(/foto/);
    expect(validateBanner({ ...banner, title: '' })).toMatch(/título/);
    expect(validateBanner({ ...banner, ctaLabel: ' ' })).toMatch(/botón/);
    for (const href of ['//evil.com', 'javascript:alert(1)', 'http://x.com']) {
      expect(validateBanner({ ...banner, ctaHref: href })).toMatch(/enlace/i);
    }
    expect(validateBanner({ ...banner, ctaHref: 'https://wa.me/51' })).toBeNull();
  });
});
