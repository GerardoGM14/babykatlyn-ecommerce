import { describe, expect, it } from 'vitest';
import { seedCatalogRepository } from '../api/seedCatalogRepository';
import { createCatalogService } from './catalogService';

// Mismas reglas que con la API, sobre el catálogo de @bk/seed en memoria.
const catalogService = createCatalogService(seedCatalogRepository);

describe('catalogService', () => {
  it('el menú solo muestra categorías con productos', async () => {
    const cats = await catalogService.menuCategories();
    expect(cats.length).toBeGreaterThan(0);
    for (const c of cats) expect(c.subcategories.some((s) => s.productCount > 0)).toBe(true);
    expect(cats.find((c) => c.slug === 'juguetes')).toBeUndefined();
  });

  it('los círculos de la portada tienen foto, no se repiten y respetan el límite', async () => {
    const shortcuts = await catalogService.homeShortcuts(12);
    expect(shortcuts.length).toBeLessThanOrEqual(12);
    expect(new Set(shortcuts.map((s) => s.name)).size).toBe(shortcuts.length);
    for (const s of shortcuts) {
      expect(s.imageUrl).toBeTruthy();
      expect(s.href).toMatch(/^\/categoria\/[a-z0-9-]+\/[a-z0-9-]+$/);
    }
  });

  it('"Para ti" trae productos con foto de varias categorías', async () => {
    const products = await catalogService.forYou(10);
    expect(products).toHaveLength(10);
    for (const p of products) expect(p.imageUrl).toBeTruthy();
    expect(new Set(products.map((p) => p.categorySlug)).size).toBeGreaterThan(1);
  });

  it('pagina los productos de una categoría', async () => {
    const page1 = await catalogService.products('bebe-0-3', undefined, 1);
    const page2 = await catalogService.products('bebe-0-3', undefined, 2);
    expect(page1.items).toHaveLength(24);
    expect(page1.total).toBeGreaterThan(24);
    expect(page2.items[0]?.slug).not.toBe(page1.items[0]?.slug);
    for (const p of page1.items) expect(p.categorySlug).toBe('bebe-0-3');
  });

  it('filtra por subcategoría usando su slug', async () => {
    const page = await catalogService.products('accesorios', 'medias', 1);
    expect(page.total).toBeGreaterThan(0);
    for (const p of page.items) expect(p.subcategory).toBe('Medias');
  });

  it('encuentra un producto por slug y devuelve null si no existe', async () => {
    expect((await catalogService.product('vel003'))?.code).toBe('VEL003');
    expect(await catalogService.product('no-existe')).toBeNull();
  });

  it('los relacionados no incluyen el mismo producto y priorizan su subcategoría', async () => {
    const product = (await catalogService.product('vel003'))!;
    const related = await catalogService.related(product, 5);
    expect(related.length).toBeGreaterThan(0);
    expect(related.find((p) => p.slug === product.slug)).toBeUndefined();
    expect(related[0]?.subcategory).toBe(product.subcategory);
  });
});
