import { describe, expect, it } from 'vitest';
import { priceView } from './pricing';
import type { Product } from './types';

const base: Product = {
  slug: 'vestido',
  code: 'VEL001',
  name: 'Vestido',
  categorySlug: 'nina-4-12',
  categoryName: 'Prendas de niña 4–12 años',
  subcategory: 'Vestidos elegantes',
  price: 65,
  sizes: ['5 - 6 años'],
  material: 'Tul',
  imageUrl: null,
  exclusive: false,
  isClothing: true,
  ageRange: '4-12 años',
  inStock: true,
};

describe('priceView', () => {
  it('muestra el precio normal sin oferta', () => {
    const v = priceView(base);
    expect(v.main).toBe('S/ 65.00');
    expect(v.onSale).toBe(false);
    expect(v.compareAt).toBeUndefined();
  });

  it('muestra el precio anterior tachado cuando está en oferta', () => {
    const v = priceView({ ...base, price: 49.9, compareAt: 59.9 });
    expect(v.onSale).toBe(true);
    expect(v.compareAt).toBe('S/ 59.90');
  });

  it('calcula el porcentaje de rebaja redondeado', () => {
    expect(priceView({ ...base, price: 19.94, compareAt: 30.21 }).discountPercent).toBe(34);
    expect(priceView({ ...base, price: 50, compareAt: 100 }).discountPercent).toBe(50);
    expect(priceView(base).discountPercent).toBeUndefined();
  });

  it('ignora un precio anterior menor o igual (no es oferta)', () => {
    expect(priceView({ ...base, compareAt: 65 }).onSale).toBe(false);
    expect(priceView({ ...base, compareAt: 40 }).compareAt).toBeUndefined();
  });
});
