export type HeroSlide = {
  id: string;
  tag: string;
  title: string;
  text: string;
  cta: { label: string; href: string };
  image: { url: string; alt: string; position?: string };
};

/** TODO(contenido): los banners se editarán desde el admin (módulo contenido del backend). */
export const heroSlides: HeroSlide[] = [
  {
    id: 'coleccion',
    tag: 'Nueva colección',
    title: 'Vestiditos para sus días más tiernos',
    text: 'Algodón suave y detalles hechos con cariño, de 0 a 12 años.',
    cta: { label: 'Ver novedades', href: '/categoria/bebe-1-3' },
    image: { url: '/demo/hero-peluches.jpg', alt: 'Niña con vestido rosado abrazando peluches', position: 'center 28%' },
  },
  {
    id: 'pijamas',
    tag: 'Temporada de pijamas',
    title: 'Pijamas que abrazan',
    text: 'Algodón y satín en tallas de 9 meses a 10 años.',
    cta: { label: 'Ver pijamas', href: '/categoria/nina-3-10/pijamas' },
    image: { url: '/demo/hero-pijamas.jpg', alt: 'Niñas en pijamas', position: '62% center' },
  },
  {
    id: 'fiesta',
    tag: 'Para su cumpleaños',
    title: 'Vestidos de fiesta con tul',
    text: 'Para que brille en su día especial.',
    cta: { label: 'Ver temáticas', href: '/categoria/bebe-1-3/tematicas-cumplemes' },
    image: { url: '/demo/hero-fiesta.jpg', alt: 'Niña con vestido de tul en su cumpleaños', position: 'center 40%' },
  },
];
