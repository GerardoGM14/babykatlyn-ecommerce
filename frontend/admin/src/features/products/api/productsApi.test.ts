import { describe, expect, it } from 'vitest';
import type { ProductQuery } from '../model/types';
import { productsApi } from './productsApi';

const query = (q: Partial<ProductQuery> = {}): ProductQuery => ({
  page: 1,
  pageSize: 10,
  search: '',
  category: '',
  status: 'todos',
  ...q,
});

describe('productsApi.list', () => {
  it('pagina el catálogo', async () => {
    const page = await productsApi.list(query());
    expect(page.items).toHaveLength(10);
    expect(page.total).toBeGreaterThan(400);
  });

  it('busca sin importar tildes ni mayúsculas, también por código', async () => {
    const byName = await productsApi.list(query({ search: 'CARDIGAN' }));
    expect(byName.total).toBeGreaterThan(0);
    const byCode = await productsApi.list(query({ search: 'vel003' }));
    expect(byCode.items[0]?.code).toBe('VEL003');
  });

  it('filtra por categoría y por productos sin foto', async () => {
    const acc = await productsApi.list(query({ category: 'accesorios', pageSize: 500 }));
    for (const p of acc.items) expect(p.categorySlug).toBe('accesorios');
    const noPhoto = await productsApi.list(query({ status: 'sin-foto', pageSize: 500 }));
    expect(noPhoto.total).toBeGreaterThan(0);
    for (const p of noPhoto.items) expect(p.imageUrl).toBeNull();
  });

  it('marca exclusivos y los encuentra con el filtro', async () => {
    const [first] = (await productsApi.list(query())).items;
    await productsApi.setExclusive(first!.id, true);
    const exclusives = await productsApi.list(query({ status: 'exclusivos' }));
    expect(exclusives.items.map((p) => p.id)).toContain(first!.id);
  });

  it('oculta, elimina y restaura un producto en su misma posición', async () => {
    const [, second] = (await productsApi.list(query())).items;
    await productsApi.setStatus(second!.id, 'oculto');
    expect((await productsApi.list(query({ status: 'ocultos' }))).items.map((p) => p.id)).toContain(second!.id);

    const index = productsApi.indexOf(second!.id);
    const removed = await productsApi.remove(second!.id);
    expect(productsApi.indexOf(second!.id)).toBe(-1);
    await productsApi.restore(removed, index);
    expect(productsApi.indexOf(second!.id)).toBe(index);
  });

  it('rebaja el precio, lo encuentra en rebajados y lo restaura', async () => {
    const [, , third] = (await productsApi.list(query())).items;
    const original = third!.price;
    const rebajado = await productsApi.setSalePrice(third!.id, original - 5);
    expect(rebajado.price).toBe(original - 5);
    expect(rebajado.compareAt).toBe(original);
    expect((await productsApi.list(query({ status: 'rebajados', pageSize: 500 }))).items.map((p) => p.id)).toContain(third!.id);

    // Cambiar la rebaja mantiene el precio original como referencia
    expect((await productsApi.setSalePrice(third!.id, original - 8)).compareAt).toBe(original);

    const restaurado = await productsApi.setSalePrice(third!.id, null);
    expect(restaurado.price).toBe(original);
    expect(restaurado.compareAt).toBeNull();
  });

  it('rechaza una rebaja que no baja el precio', async () => {
    const [first] = (await productsApi.list(query())).items;
    await expect(productsApi.setSalePrice(first!.id, first!.price)).rejects.toThrow('menor que');
    await expect(productsApi.setSalePrice(first!.id, 0)).rejects.toThrow();
  });

  it('cuenta los productos sin foto para el resumen', async () => {
    const { items, total } = await productsApi.withoutPhoto(3);
    expect(items).toHaveLength(3);
    expect(total).toBeGreaterThan(3);
  });
});
