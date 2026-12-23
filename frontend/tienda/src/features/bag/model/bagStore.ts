import { createLocalStore } from '@/shared/lib/localStore';

export type BagItem = {
  productSlug: string;
  name: string;
  /** Talla elegida (por edad). null si el producto no tiene tallas. */
  size: string | null;
  unitPrice: number;
  imageUrl: string | null;
  quantity: number;
  /** Cuenta para el envío gratis (solo ropa). Los ítems guardados antes de este campo cuentan como ropa. */
  isClothing?: boolean;
};

export const MAX_QUANTITY = 20;

const same = (a: Pick<BagItem, 'productSlug' | 'size'>, b: Pick<BagItem, 'productSlug' | 'size'>) =>
  a.productSlug === b.productSlug && a.size === b.size;

const store = createLocalStore<BagItem[]>('bk:bolsa', []);

/** Bolsa de compras (se paga con voucher o se coordina por WhatsApp). */
export const bag = {
  useItems: store.useValue,
  /** Lectura directa (fuera de React). */
  items: store.get,

  add(item: Omit<BagItem, 'quantity'>) {
    store.set((items) => {
      const found = items.find((i) => same(i, item));
      if (found) return items.map((i) => (i === found ? { ...i, quantity: Math.min(MAX_QUANTITY, i.quantity + 1) } : i));
      return [...items, { ...item, quantity: 1 }];
    });
  },

  setQuantity(item: Pick<BagItem, 'productSlug' | 'size'>, quantity: number) {
    const q = Math.max(1, Math.min(MAX_QUANTITY, Math.round(quantity)));
    store.set((items) => items.map((i) => (same(i, item) ? { ...i, quantity: q } : i)));
  },

  remove(item: Pick<BagItem, 'productSlug' | 'size'>) {
    store.set((items) => items.filter((i) => !same(i, item)));
  },

  clear() {
    store.set(() => []);
  },

  count(items: BagItem[]): number {
    return items.reduce((n, i) => n + i.quantity, 0);
  },
};
