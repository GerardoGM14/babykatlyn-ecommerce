import { categorias, slugify } from '@bk/seed';
import { describe, expect, it } from 'vitest';
import { seedCatalogRepository } from '@/features/catalog/api/seedCatalogRepository';
import { heroSlides } from '@/features/home/model/heroSlides';
import { buildMainNav, buildNavCategories } from './navigation';

const navCategories = buildNavCategories(await seedCatalogRepository.listCategories());
const mainNav = buildMainNav(navCategories);

describe('navCategories', () => {
  it('muestra todas las categorías de la dueña, también las que aún no tienen productos', () => {
    expect(navCategories.map((c) => c.href)).toEqual(categorias.map((c) => `/categoria/${c.slug}`));
  });

  it('una categoría vacía (Juguetes) lista igual sus subcategorías', () => {
    const juguetes = navCategories.find((c) => c.href === '/categoria/juguetes');
    expect(juguetes?.subcategories.map((s) => s.label)).toEqual(['Carros eléctricos', 'Juegos didácticos']);
    expect(juguetes?.subcategories[0]?.href).toBe('/categoria/juguetes/carros-electricos');
  });

  it('las categorías con productos solo listan subcategorías con productos', () => {
    const bebe = navCategories.find((c) => c.href === '/categoria/bebe-0-3');
    const total = categorias.find((c) => c.slug === 'bebe-0-3')!.subcategories.length;
    expect(bebe!.subcategories.length).toBeGreaterThan(0);
    expect(bebe!.subcategories.length).toBeLessThanOrEqual(total);
  });

  it('el menú principal empieza en Inicio y termina en Cómo comprar', () => {
    expect(mainNav[0]).toEqual({ label: 'Inicio', href: '/' });
    expect(mainNav.at(-1)?.href).toBe('/#como-comprar');
  });

  it('sin categorías (API caída) el menú solo tiene Inicio y Cómo comprar', () => {
    expect(buildMainNav(buildNavCategories([])).map((l) => l.href)).toEqual(['/', '/#como-comprar']);
  });
});

describe('heroSlides', () => {
  it('cada banner enlaza a una categoría (y subcategoría) que existe', () => {
    for (const slide of heroSlides) {
      const [, , cat, sub] = slide.cta.href.split('/');
      const categoria = categorias.find((c) => c.slug === cat);
      expect(categoria, slide.cta.href).toBeDefined();
      if (sub) expect(categoria!.subcategories.map(slugify), slide.cta.href).toContain(sub);
    }
  });
});
