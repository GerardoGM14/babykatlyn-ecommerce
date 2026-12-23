import { BagIcon, HeartIcon, Sticker, cn } from '@bk/ui';
import { priceView } from '../model/pricing';
import type { Product } from '../model/types';
import { ProductImage } from './ProductImage';

type Props = {
  product: Product;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  /** Agrega directo si hay una sola talla; si hay varias, lleva a la ficha para elegir. */
  onAdd: () => void;
  eager?: boolean;
};

export function ProductCard({ product, isFavorite, onToggleFavorite, onAdd, eager }: Props) {
  const price = priceView(product);
  const href = `/producto/${product.slug}`;
  const needsSize = product.sizes.length > 1;

  return (
    // h-full + mt-auto en el precio: en una fila, todos los precios quedan a la misma altura
    // aunque los nombres ocupen distinto número de líneas.
    <article className={cn('flex h-full flex-col gap-2.5', !product.inStock && 'opacity-60')}>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-rosa-logo">
        <a href={href} tabIndex={-1} aria-hidden="true" className="block size-full">
          <ProductImage src={product.imageUrl} alt="" eager={eager} className="transition-transform duration-500 hover:scale-[1.03]" />
        </a>
        <span className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
          {product.exclusive && <Sticker tone="cacao">Exclusivo</Sticker>}
          {!product.inStock && <Sticker tone="cacao">Agotado</Sticker>}
        </span>
        {product.ageRange && (
          <span className="absolute top-2.5 right-2.5 rounded-full bg-crema/90 px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap text-cacao">
            <span className="sr-only">Edad: </span>
            {product.ageRange}
          </span>
        )}
        <button
          type="button"
          onClick={onToggleFavorite}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? `Quitar ${product.name} de favoritos` : `Agregar ${product.name} a favoritos`}
          className="absolute right-2.5 bottom-2.5 grid size-10 place-items-center rounded-full border border-linea bg-white text-rosa transition-colors hover:bg-rosa-niebla"
        >
          <HeartIcon size={18} fill={isFavorite ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="flex flex-col gap-0.5">
        {product.subcategory && (
          <span className="text-[11px] font-bold tracking-[0.14em] text-rosa uppercase">{product.subcategory}</span>
        )}
        <a href={href} className="text-[14.5px] leading-snug font-medium text-cacao hover:text-rosa-oscuro">
          {product.name}
        </a>
        {product.sizes.length > 0 && (
          <span className="text-[12.5px] text-cacao-suave">
            {product.sizes.length === 1 ? product.sizes[0] : `${product.sizes.length} tallas`}
          </span>
        )}
      </div>

      <div className="mt-auto flex items-end justify-between gap-2">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn('text-[16.5px] font-semibold whitespace-nowrap', price.onSale ? 'text-rosa' : 'text-cacao')}>
            {price.main}
          </span>
          {price.discountPercent && (
            <span className="rounded-md bg-rosa-niebla px-1.5 py-0.5 text-[12px] font-bold whitespace-nowrap text-rosa-oscuro">
              <span className="sr-only">Rebaja de </span>-{price.discountPercent}%
            </span>
          )}
          {price.compareAt && (
            <span className="text-[13px] whitespace-nowrap text-cacao-suave line-through">
              <span className="sr-only">Antes </span>
              {price.compareAt}
            </span>
          )}
        </span>
        {needsSize ? (
          <a
            href={href}
            aria-label={`Elegir talla de ${product.name}`}
            className="grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-rosa bg-rosa text-white transition-colors hover:border-rosa-oscuro hover:bg-rosa-oscuro"
          >
            <BagIcon size={19} />
          </a>
        ) : (
          <button
            type="button"
            onClick={onAdd}
            disabled={!product.inStock}
            aria-label={product.inStock ? `Agregar ${product.name} a la bolsa` : `${product.name} está agotado`}
            className="grid size-11 shrink-0 place-items-center rounded-full border-[1.5px] border-rosa bg-rosa text-white transition-colors hover:border-rosa-oscuro hover:bg-rosa-oscuro disabled:border-linea disabled:bg-white disabled:text-cacao-suave"
          >
            <BagIcon size={19} />
          </button>
        )}
      </div>
    </article>
  );
}
