import productosJson from './productos.json';

/** Categorías y subcategorías definidas por la dueña (2026-12-01). */
export type SeedCategory = {
  slug: string;
  name: string;
  /** Texto corto para menús: "Bebé 0–3". */
  shortName: string;
  /** Rango de edad que se muestra sobre la foto de cada prenda ("0-3 años"). Solo en ropa por edad. */
  ageRange: string | null;
  /** Cuenta para el envío gratis desde S/200 (solo ropa). */
  isClothing: boolean;
  subcategories: string[];
};

const SUBCATEGORIAS_ROPA_NINA = [
  'Vintage',
  'Conjuntos jeans',
  'Temáticas cumplemes',
  'Rompers de verano',
  'Vestidos elegantes',
  'Vestidos de tul',
  'Vestidos para bautizo',
  'Vestidos coreanos',
  'Prendas de verano',
  'Casacas jeans',
  'Overoles',
  'Ropa de baño',
  'Packs',
  'Pantalones y short',
  'Pijamas',
  'Prendas invierno',
  'Cárdigan y suéteres',
  'Blusas y camisas',
  'Navideños',
  'Liquidación',
];

export const categorias: SeedCategory[] = [
  {
    slug: 'bebe-0-3',
    name: 'Prendas de bebé 0–3 años',
    shortName: 'Bebé 0–3 años',
    ageRange: '0-3 años',
    isClothing: true,
    subcategories: SUBCATEGORIAS_ROPA_NINA,
  },
  {
    slug: 'nina-4-12',
    name: 'Prendas de niña 4–12 años',
    shortName: 'Niña 4–12 años',
    ageRange: '4-12 años',
    isClothing: true,
    subcategories: SUBCATEGORIAS_ROPA_NINA,
  },
  {
    slug: 'ninos',
    name: 'Niños',
    shortName: 'Niños',
    ageRange: null,
    isClothing: true,
    subcategories: ['Pijamas', 'Conjuntos de invierno', 'Conjuntos de verano'],
  },
  {
    slug: 'accesorios',
    name: 'Accesorios',
    shortName: 'Accesorios',
    ageRange: null,
    isClothing: false,
    subcategories: [
      'Medias',
      'Pantimedias',
      'Sombreros y gorros',
      'Zapatos',
      'Coronas y vinchas',
      'Decoración',
      'Accesorios de cabello',
    ],
  },
  {
    slug: 'juguetes',
    name: 'Juguetes',
    shortName: 'Juguetes',
    ageRange: null,
    isClothing: false,
    subcategories: ['Carros eléctricos', 'Juegos didácticos'],
  },
];

export type SeedProduct = {
  slug: string;
  /** Código del catálogo (RVI001). Algunos accesorios no tienen. */
  code: string | null;
  name: string;
  category: string;
  subcategory: string | null;
  /** Precio de venta actual. */
  price: number;
  /** Precio anterior (tachado) cuando el producto está rebajado; null si no tiene rebaja. */
  compareAt?: number | null;
  /** Tallas por edad tal como vienen del catálogo ("6 - 9 meses", "21 (12.3cm)"). */
  sizes: string[];
  material: string | null;
  /** Ruta pública de la foto (servida por la tienda en /catalogo) o null si aún no tiene. */
  image: string | null;
  /** Exclusivo: se vende por serie y tiene precio propio. Se marca desde el admin. */
  exclusive: boolean;
  /** De qué catálogo y página de Canva salió (para revisar). */
  source: string;
};

export const productos = productosJson as SeedProduct[];

export function categoriaPorSlug(slug: string): SeedCategory | undefined {
  return categorias.find((c) => c.slug === slug);
}

/** "Vestidos de tul" → "vestidos-de-tul" (para URLs). */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
