import { bag } from '@/features/bag/model/bagStore';
import { favorites } from '../model/favoritesStore';
import type { Product } from '../model/types';
import { ProductCard } from './ProductCard';

/** Isla: grilla de productos con favoritos y agregar a la bolsa. */
export function ProductGrid({ products, eagerCount = 5 }: { products: Product[]; eagerCount?: number }) {
  const favoriteIds = favorites.useIds();

  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-4 lg:grid-cols-5">
      {products.map((product, i) => (
        <li key={product.slug}>
          <ProductCard
            product={product}
            eager={i < eagerCount}
            isFavorite={favoriteIds.includes(product.slug)}
            onToggleFavorite={() => favorites.toggle(product.slug)}
            onAdd={() =>
              bag.add({
                productSlug: product.slug,
                name: product.name,
                size: product.sizes[0] ?? null,
                unitPrice: product.price,
                imageUrl: product.imageUrl,
              })
            }
          />
        </li>
      ))}
    </ul>
  );
}
