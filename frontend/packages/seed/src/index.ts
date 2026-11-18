import productosJson from './productos.json';

/** Categorías y subcategorías definidas por la dueña (2026-12-01). */
export type SeedCategory = {
  slug: string;
  name: string;
  /** Texto corto para menús: "Bebé 1–3". */
  shortName: string;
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
    slug: 'bebe-1-3',
    name: 'Prendas de bebé 1–3 años',
    shortName: 'Bebé 1–3 años',
    isClothing: true,
    subcategories: SUBCATEGORIAS_ROPA_NINA,
  },
  {
    slug: 'nina-3-10',
    name: 'Prendas de niña 3–10 años',
    shortName: 'Niña 3–10 años',
    isClothing: true,
    subcategories: SUBCATEGORIAS_ROPA_NINA,
  },
  {
    slug: 'ninos',
    name: 'Niños',
    shortName: 'Niños',
    isClothing: true,
    subcategories: ['Pijamas', 'Conjuntos de invierno', 'Conjuntos de verano'],
  },
  {
    slug: 'accesorios',
    name: 'Accesorios',
    shortName: 'Accesorios',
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
  price: number;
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
