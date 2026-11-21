import { createLocalStore } from '@/shared/lib/localStore';

export type BagItem = {
  productSlug: string;
  name: string;
  /** Talla elegida (por edad). null si el producto no tiene tallas. */
  size: string | null;
  unitPrice: number;
  imageUrl: string | null;
  quantity: number;
};

const store = createLocalStore<BagItem[]>('bk:bolsa', []);

/** Bolsa de compras (se paga con voucher o se coordina por WhatsApp). */
export const bag = {
  useItems: store.useValue,

  add(item: Omit<BagItem, 'quantity'>) {
    store.set((items) => {
      const found = items.find((i) => i.productSlug === item.productSlug && i.size === item.size);
      if (found) return items.map((i) => (i === found ? { ...i, quantity: i.quantity + 1 } : i));
      return [...items, { ...item, quantity: 1 }];
    });
  },

  count(items: BagItem[]): number {
    return items.reduce((n, i) => n + i.quantity, 0);
  },
};
