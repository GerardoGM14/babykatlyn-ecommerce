import { categorias, productos } from '@bk/seed';
import { mockLatency } from '@/shared/lib/mockLatency';
import type { AdminProduct, CategoryOption, Page, ProductQuery, ProductStatus } from '../model/types';

/**
 * Catálogo inicial importado de Canva (@bk/seed), en memoria (los cambios se pierden al recargar).
 * TODO(catálogo): conectar con GET/PATCH/DELETE /api/v1/admin/productos.
 */
let db: AdminProduct[] = productos.map((p) => ({
  id: p.slug,
  code: p.code,
  name: p.name,
  categorySlug: p.category,
  categoryName: categorias.find((c) => c.slug === p.category)?.shortName ?? p.category,
  subcategory: p.subcategory,
  imageUrl: p.image,
  price: p.price,
  compareAt: p.compareAt ?? null,
  sizes: p.sizes,
  material: p.material,
  exclusive: p.exclusive,
  status: 'activo',
}));

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function update(id: string, patch: Partial<AdminProduct>) {
  db = db.map((p) => (p.id === id ? { ...p, ...patch } : p));
}

export const productsApi = {
  async list(q: ProductQuery): Promise<Page<AdminProduct>> {
    await mockLatency();
    const term = normalize(q.search.trim());
    const filtered = db.filter((p) => {
      if (term && !normalize(`${p.name} ${p.code ?? ''} ${p.subcategory ?? ''}`).includes(term)) return false;
      if (q.category && p.categorySlug !== q.category) return false;
      if (q.status === 'activos' && p.status !== 'activo') return false;
      if (q.status === 'ocultos' && p.status !== 'oculto') return false;
      if (q.status === 'exclusivos' && !p.exclusive) return false;
      if (q.status === 'rebajados' && p.compareAt === null) return false;
      if (q.status === 'sin-foto' && p.imageUrl) return false;
      return true;
    });
    const start = (q.page - 1) * q.pageSize;
    return { items: filtered.slice(start, start + q.pageSize), total: filtered.length };
  },

  /** Productos sin foto (para completar desde el admin). */
  async withoutPhoto(limit = 5): Promise<{ items: AdminProduct[]; total: number }> {
    await mockLatency(800);
    const items = db.filter((p) => !p.imageUrl);
    return { items: items.slice(0, limit), total: items.length };
  },

  async categories(): Promise<CategoryOption[]> {
    return categorias.map((c) => ({ slug: c.slug, name: c.shortName }));
  },

  async setStatus(id: string, status: ProductStatus): Promise<void> {
    await mockLatency(300);
    update(id, { status });
  },

  async setExclusive(id: string, exclusive: boolean): Promise<void> {
    await mockLatency(300);
    update(id, { exclusive });
  },

  /**
   * Rebaja el precio: el precio actual (o el original, si ya estaba rebajado) pasa a mostrarse tachado.
   * Con null quita la rebaja y vuelve al precio original.
   */
  async setSalePrice(id: string, salePrice: number | null): Promise<AdminProduct> {
    await mockLatency(300);
    const product = db.find((p) => p.id === id);
    if (!product) throw new Error('El producto ya no existe.');
    const original = product.compareAt ?? product.price;
    if (salePrice === null) {
      update(id, { price: original, compareAt: null });
    } else {
      if (!(salePrice > 0 && salePrice < original)) {
        throw new Error(`El precio rebajado debe ser mayor que 0 y menor que S/ ${original.toFixed(2)}.`);
      }
      update(id, { price: Math.round(salePrice * 100) / 100, compareAt: original });
    }
    return db.find((p) => p.id === id)!;
  },

  async remove(id: string): Promise<AdminProduct> {
    await mockLatency(300);
    const product = db.find((p) => p.id === id);
    if (!product) throw new Error('El producto ya no existe.');
    db = db.filter((p) => p.id !== id);
    return product;
  },

  async restore(product: AdminProduct, index = 0): Promise<void> {
    await mockLatency(200);
    db = [...db.slice(0, index), product, ...db.slice(index)];
  },

  indexOf(id: string): number {
    return db.findIndex((p) => p.id === id);
  },
};
