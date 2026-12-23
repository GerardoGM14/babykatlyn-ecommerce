/** Categoría principal (Bebé 0–3, Niña 4–12, Niños, Accesorios, Juguetes) con sus subcategorías. */
export type Category = {
  slug: string;
  name: string;
  shortName: string;
  isClothing: boolean;
  /** Rango de edad que se muestra sobre la foto ("0-3 años"); null si no aplica. */
  ageRange: string | null;
  subcategories: Subcategory[];
  /** Filtros por edad ("6 - 9 meses", "5 años") con cuántos productos tienen. Vacío si no aplica. */
  ageFilters: AgeFilter[];
};

export type AgeFilter = { slug: string; label: string; productCount: number };

export type Subcategory = {
  slug: string;
  name: string;
  /** Foto para el círculo de la portada (la de algún producto de esa subcategoría). */
  imageUrl: string | null;
  productCount: number;
};

export type Product = {
  slug: string;
  code: string | null;
  name: string;
  categorySlug: string;
  categoryName: string;
  subcategory: string | null;
  price: number;
  /** Precio anterior (tachado) cuando está en oferta. */
  compareAt?: number;
  /** Tallas por edad que ofrece este producto. */
  sizes: string[];
  material: string | null;
  imageUrl: string | null;
  /** Exclusivo: se vende por serie y tiene precio propio. */
  exclusive: boolean;
  isClothing: boolean;
  /** Rango de edad de su categoría para mostrar sobre la foto ("0-3 años"); null si no aplica. */
  ageRange: string | null;
  inStock: boolean;
};

export type ProductPage = {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
};
