import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { categoriaPorSlug, categorias, productos, slugify } from './index';

const tiendaPublic = fileURLToPath(new URL('../../../tienda/public', import.meta.url));

describe('categorías', () => {
  it('tienen slugs únicos y en formato URL', () => {
    const slugs = categorias.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('no repiten subcategorías dentro de una misma categoría', () => {
    for (const c of categorias) expect(new Set(c.subcategories).size).toBe(c.subcategories.length);
  });

  it('marcan como ropa solo las categorías de prendas (envío gratis)', () => {
    expect(categoriaPorSlug('accesorios')?.isClothing).toBe(false);
    expect(categoriaPorSlug('juguetes')?.isClothing).toBe(false);
    expect(categoriaPorSlug('bebe-1-3')?.isClothing).toBe(true);
  });
});

describe('productos del catálogo inicial', () => {
  it('tienen slugs únicos', () => {
    const slugs = productos.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('pertenecen a una categoría y subcategoría existentes', () => {
    for (const p of productos) {
      const cat = categoriaPorSlug(p.category);
      expect(cat, p.slug).toBeDefined();
      if (p.subcategory) expect(cat!.subcategories, p.slug).toContain(p.subcategory);
    }
  });

  it('tienen nombre y precio válidos', () => {
    for (const p of productos) {
      expect(p.name.trim().length, p.slug).toBeGreaterThan(0);
      expect(p.price, p.slug).toBeGreaterThan(0);
      expect(Number.isFinite(p.price), p.slug).toBe(true);
    }
  });

  it('no traen tallas vacías ni con la cantidad del Canva "(2)"', () => {
    for (const p of productos) {
      for (const s of p.sizes) {
        expect(s.trim(), p.slug).not.toBe('');
        expect(s, p.slug).not.toMatch(/\(\d+\)/);
      }
    }
  });

  it('apuntan a fotos que existen en la tienda', () => {
    const conFoto = productos.filter((p) => p.image);
    expect(conFoto.length).toBeGreaterThan(0);
    for (const p of conFoto) expect(existsSync(`${tiendaPublic}${p.image}`), p.image!).toBe(true);
  });
});

describe('slugify', () => {
  it('quita tildes y espacios', () => {
    expect(slugify('Cárdigan y suéteres')).toBe('cardigan-y-sueteres');
    expect(slugify('  Ropa de baño ')).toBe('ropa-de-bano');
  });
});
