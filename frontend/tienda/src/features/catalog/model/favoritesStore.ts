import { createLocalStore } from '@/shared/lib/localStore';

const store = createLocalStore<string[]>('bk:favoritos', []);

export const favorites = {
  useIds: store.useValue,
  toggle(productId: string) {
    store.set((ids) => (ids.includes(productId) ? ids.filter((id) => id !== productId) : [...ids, productId]));
  },
};
