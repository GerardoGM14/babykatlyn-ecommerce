import { money } from '@/shared/lib/money';
import type { Product } from './types';

export type PriceView = {
  main: string;
  compareAt?: string;
  onSale: boolean;
  /** Porcentaje de rebaja redondeado ("34" → se muestra -34%). Solo cuando está en oferta. */
  discountPercent?: number;
};

/** Cómo se muestra el precio. Lógica pura, sin UI. */
export function priceView(product: Product): PriceView {
  const onSale = product.compareAt !== undefined && product.compareAt > product.price;
  return {
    main: money(product.price),
    compareAt: onSale ? money(product.compareAt!) : undefined,
    onSale,
    discountPercent: onSale ? Math.max(1, Math.round((1 - product.price / product.compareAt!) * 100)) : undefined,
  };
}
