export type ProductStatus = 'activo' | 'oculto';

export type AdminProduct = {
  id: string;
  /** Código del catálogo (RVI001). Algunos accesorios no tienen. */
  code: string | null;
  name: string;
  categorySlug: string;
  categoryName: string;
  subcategory: string | null;
  imageUrl: string | null;
  /** Precio de venta actual. */
  price: number;
  /** Precio anterior (tachado en la tienda) cuando está rebajado; null si no tiene rebaja. */
  compareAt: number | null;
  /** Tallas por edad. */
  sizes: string[];
  material: string | null;
  /** Exclusivo: se vende por serie y tiene precio propio. */
  exclusive: boolean;
  status: ProductStatus;
};

export type StatusFilter = 'todos' | 'activos' | 'ocultos' | 'exclusivos' | 'rebajados' | 'sin-foto';

export type ProductQuery = {
  page: number;
  pageSize: number;
  search: string;
  category: string;
  status: StatusFilter;
};

export type Page<T> = { items: T[]; total: number };

export type CategoryOption = { slug: string; name: string };

/** Datos del formulario de producto (crear o editar). */
export type ProductInput = {
  name: string;
  code: string | null;
  categorySlug: string;
  subcategory: string | null;
  price: number;
  compareAt: number | null;
  sizes: string[];
  material: string | null;
  imageUrl: string | null;
  exclusive: boolean;
  status: ProductStatus;
};
